import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { open, readFile, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECK_INTERVAL_MS = 5000;
const IDLE_BEFORE_PUBLISH_MS = 60_000;
const FAILED_CHECK_RETRY_MS = 60_000;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALWAYS_EXCLUDED = new Set(["src/routeTree.gen.ts"]);
const AUTHOR_NAME = "Dariovida21";
const AUTHOR_EMAIL = "208389058+Dariovida21@users.noreply.github.com";
const COPILOT_TRAILER = "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>";
const secretPatterns = [
  ["private key", /-----BEGIN(?: [A-Z0-9]+)* PRIVATE KEY-----/],
  ["GitHub token", /\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["Supabase secret key", /\bsb_secret_[A-Za-z0-9_-]{20,}\b/],
  ["server-side API key", /\b(?:LOVABLE_API_KEY|SUPABASE_SERVICE_ROLE_KEY)\s*[:=]\s*["']?[A-Za-z0-9._-]{20,}/i]
];

function log(message) {
  console.log(`[auto-publish ${new Date().toLocaleTimeString("pt-BR")}] ${message}`);
}

function runGit(args, { allowFailure = false, maxBuffer = 20 * 1024 * 1024 } = {}) {
  const result = spawnSync("git", args, {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer
  });
  if (result.error) throw result.error;
  if (!allowFailure && result.status !== 0) {
    throw new Error((result.stderr || result.stdout || `git ${args.join(" ")} falhou`).trim());
  }
  return result;
}

function gitOutput(args, options) {
  return runGit(args, options).stdout;
}

function parseStatus() {
  const output = gitOutput(["status", "--porcelain=v1", "-z", "--untracked-files=all", "--no-renames"]);
  return output.split("\0").filter(Boolean).map((entry) => ({
    state: entry.slice(0, 2),
    path: entry.slice(3).replace(/\\/g, "/")
  }));
}

function parseNulPaths(output) {
  return output.split("\0").filter(Boolean).map((value) => value.replace(/\\/g, "/"));
}

function isSensitivePath(filePath) {
  return filePath.startsWith(".vscode/")
    || /(^|\/)\.env(?:\.|$)/i.test(filePath)
    || /(^|\/)(?:id_rsa|id_ed25519)(?:\.pub)?$/i.test(filePath)
    || /\.(?:pem|key|p12|pfx|keystore|secret)$/i.test(filePath);
}

function getCandidates(status, baselinePaths, trackedPaths) {
  return status
    .filter(({ state, path: filePath }) => (
      state !== "??"
      && trackedPaths.has(filePath)
      && !baselinePaths.has(filePath)
      && !ALWAYS_EXCLUDED.has(filePath)
      && !isSensitivePath(filePath)
    ))
    .map(({ path: filePath }) => filePath)
    .sort();
}

async function fingerprint(paths) {
  const hash = createHash("sha256");
  for (const filePath of paths) {
    hash.update(`${filePath}\0`);
    const absolutePath = path.resolve(ROOT, ...filePath.split("/"));
    try {
      const details = await stat(absolutePath);
      if (details.size > MAX_FILE_SIZE_BYTES) {
        return { value: "", oversized: filePath };
      }
      hash.update(await readFile(absolutePath));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      hash.update("[deleted]");
    }
  }
  return { value: hash.digest("hex"), oversized: "" };
}

function hasSecret(diff) {
  const addedLines = diff.split(/\r?\n/)
    .filter((line) => line.startsWith("+") && !line.startsWith("+++"))
    .join("\n");
  return secretPatterns.find(([label, pattern]) => pattern.test(addedLines))?.[0] || "";
}

function runNpm(args) {
  const command = process.platform === "win32" ? "npm.cmd" : "npm";
  const result = spawnSync(command, args, {
    cwd: ROOT,
    stdio: "inherit",
    shell: process.platform === "win32"
  });
  if (result.error) throw result.error;
  return result.status === 0;
}

function stagePaths(paths) {
  const literalPaths = paths.map((filePath) => `:(literal)${filePath}`);
  runGit(["add", "--update", "--", ...literalPaths]);
}

function unstagePaths(paths) {
  const literalPaths = paths.map((filePath) => `:(literal)${filePath}`);
  runGit(["reset", "-q", "HEAD", "--", ...literalPaths]);
}

function stagedPaths() {
  return parseNulPaths(gitOutput(["diff", "--cached", "--name-only", "-z"]));
}

function checkStagedSecrets() {
  const diff = gitOutput(["diff", "--cached", "--no-ext-diff", "--unified=0"], {
    maxBuffer: 50 * 1024 * 1024
  });
  return hasSecret(diff);
}

function commitStaged(paths) {
  const now = new Date().toISOString().replace("T", " ").slice(0, 16);
  const literalPaths = paths.map((filePath) => `:(literal)${filePath}`);
  runGit([
    "-c", `user.name=${AUTHOR_NAME}`,
    "-c", `user.email=${AUTHOR_EMAIL}`,
    "commit",
    "--only",
    "-m", `Auto-publish completed changes (${now})`,
    "-m", COPILOT_TRAILER,
    "--",
    ...literalPaths
  ]);
}

function pushToMain() {
  runGit(["push", "origin", "HEAD:main"]);
}

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function acquireLock() {
  const lockPath = path.resolve(ROOT, gitOutput(["rev-parse", "--git-path", "auto-publish.lock"]).trim());
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const lock = await open(lockPath, "wx");
      await lock.writeFile(`${process.pid}\n`);
      await lock.close();
      return lockPath;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      let pid = 0;
      try {
        pid = Number((await readFile(lockPath, "utf8")).trim());
      } catch {
        await unlink(lockPath).catch(() => {});
        continue;
      }
      if (Number.isInteger(pid) && pid > 0) {
        try {
          process.kill(pid, 0);
          log("A automação já está ativa nesta pasta; esta cópia vai encerrar.");
          return "";
        } catch (probeError) {
          if (probeError.code === "EPERM") {
            log("A automação já está ativa nesta pasta; esta cópia vai encerrar.");
            return "";
          }
          if (probeError.code !== "ESRCH") throw probeError;
        }
      }
      await unlink(lockPath).catch(() => {});
    }
  }
  throw new Error("Não foi possível obter o bloqueio da automação.");
}

async function checkOnly() {
  const branch = gitOutput(["branch", "--show-current"]).trim();
  const status = parseStatus();
  const trackedPaths = new Set(parseNulPaths(gitOutput(["ls-tree", "-r", "--name-only", "-z", "HEAD"])));
  const baselinePaths = new Set(status.map((entry) => entry.path));
  const candidates = getCandidates(status, baselinePaths, trackedPaths);
  log(`Verificação concluída. Branch: ${branch || "(desconhecida)"}. Arquivos pendentes ignorados no início: ${[...baselinePaths].join(", ") || "nenhum"}.`);
  log(`Candidatos para publicação futura: ${candidates.length}.`);
}

async function watch() {
  const branch = gitOutput(["branch", "--show-current"]).trim();
  if (branch !== "main") throw new Error(`A automação só publica na branch main; a branch atual é "${branch}".`);

  const startupStatus = parseStatus();
  const baselinePaths = new Set(startupStatus.map((entry) => entry.path));
  const trackedPaths = new Set(parseNulPaths(gitOutput(["ls-tree", "-r", "--name-only", "-z", "HEAD"])));
  let lastFingerprint = "";
  let lastChangedAt = Date.now();
  let lastFailedFingerprint = "";
  let lastFailedAt = 0;
  let lastLoggedOversize = "";
  let pendingPush = false;
  let nextPushAt = 0;
  const warnedUntracked = new Set();
  let stopping = false;
  const requestStop = () => { stopping = true; };
  process.on("SIGINT", requestStop);
  process.on("SIGTERM", requestStop);

  log("Monitorando mudanças a cada 5 segundos. Publicação após 60 segundos sem edição, testes/build aprovados e verificação de segredos.");
  if (baselinePaths.size) {
    log(`Alterações que já existiam ao iniciar não serão publicadas automaticamente: ${[...baselinePaths].join(", ")}`);
  }

  while (!stopping) {
    try {
      const now = Date.now();
      if (pendingPush && now >= nextPushAt) {
        try {
          pushToMain();
          log("Commit enviado ao GitHub; o Lovable pode sincronizar a branch main.");
          pendingPush = false;
        } catch (error) {
          log(`Push pendente; não foi possível enviar: ${error.message}`);
          nextPushAt = now + FAILED_CHECK_RETRY_MS;
        }
      }

      const status = parseStatus();
      const activePaths = new Set(status.map((entry) => entry.path));
      baselinePaths.forEach((filePath) => {
        if (!activePaths.has(filePath)) baselinePaths.delete(filePath);
      });
      const untracked = status.filter((entry) => entry.state === "??").map((entry) => entry.path);
      untracked.filter((filePath) => !warnedUntracked.has(filePath)).forEach((filePath) => {
        warnedUntracked.add(filePath);
        log(`Arquivo novo não será publicado automaticamente por segurança: ${filePath}`);
      });

      const candidates = getCandidates(status, baselinePaths, trackedPaths);
      if (!candidates.length) {
        lastFingerprint = "";
        await sleep(CHECK_INTERVAL_MS);
        continue;
      }

      const current = await fingerprint(candidates);
      if (current.oversized) {
        if (lastLoggedOversize !== current.oversized) {
          log(`Arquivo acima de 10 MB ignorado: ${current.oversized}`);
          lastLoggedOversize = current.oversized;
        }
        await sleep(CHECK_INTERVAL_MS);
        continue;
      }
      if (current.value !== lastFingerprint) {
        lastFingerprint = current.value;
        lastChangedAt = Date.now();
        lastFailedFingerprint = "";
        log(`Mudança detectada (${candidates.length} arquivo(s)); aguardando 60 segundos sem novas edições.`);
      }

      const idleFor = Date.now() - lastChangedAt;
      const retryFailedCheck = current.value === lastFailedFingerprint
        && Date.now() - lastFailedAt >= FAILED_CHECK_RETRY_MS;
      if (idleFor < IDLE_BEFORE_PUBLISH_MS
        || (current.value === lastFailedFingerprint && !retryFailedCheck)) {
        await sleep(CHECK_INTERVAL_MS);
        continue;
      }

      const alreadyStaged = stagedPaths();
      if (alreadyStaged.some((filePath) => !candidates.includes(filePath))) {
        log("Publicação pausada: há arquivos staged fora deste lote. Revise-os no Controle do Código-Fonte.");
        lastFailedFingerprint = current.value;
        lastFailedAt = Date.now();
        await sleep(CHECK_INTERVAL_MS);
        continue;
      }

      log("Executando testes e build antes da publicação…");
      const cleanDiff = runGit([
        "diff", "--check", "HEAD", "--",
        ...candidates.map((filePath) => `:(literal)${filePath}`)
      ], { allowFailure: true });
      if (cleanDiff.status !== 0) {
        log(`Publicação bloqueada por problemas de diff: ${(cleanDiff.stdout || cleanDiff.stderr).trim()}`);
        lastFailedFingerprint = current.value;
        lastFailedAt = Date.now();
        await sleep(CHECK_INTERVAL_MS);
        continue;
      }
      if (!runNpm(["test"]) || !runNpm(["run", "build"])) {
        log("Publicação bloqueada: testes ou build falharam. Corrija o problema para uma nova verificação.");
        lastFailedFingerprint = current.value;
        lastFailedAt = Date.now();
        await sleep(CHECK_INTERVAL_MS);
        continue;
      }

      const afterChecks = parseStatus();
      const stillCandidates = getCandidates(afterChecks, baselinePaths, trackedPaths);
      const afterFingerprint = await fingerprint(stillCandidates);
      if (afterFingerprint.value !== current.value || afterFingerprint.oversized) {
        log("O código mudou durante os testes; vou aguardar mais 60 segundos.");
        lastFingerprint = afterFingerprint.value;
        lastChangedAt = Date.now();
        await sleep(CHECK_INTERVAL_MS);
        continue;
      }

      stagePaths(candidates);
      const stagedFingerprint = await fingerprint(candidates);
      if (stagedFingerprint.value !== current.value) {
        unstagePaths(candidates);
        log("O código mudou durante o preparo do commit; publicação cancelada sem descartar arquivos.");
        lastFingerprint = stagedFingerprint.value;
        lastChangedAt = Date.now();
        await sleep(CHECK_INTERVAL_MS);
        continue;
      }

      const stagedNow = stagedPaths();
      if (stagedNow.some((filePath) => !candidates.includes(filePath))) {
        unstagePaths(candidates);
        log("Publicação pausada: outro arquivo foi staged durante a verificação. Nada foi descartado.");
        lastFailedFingerprint = current.value;
        lastFailedAt = Date.now();
        await sleep(CHECK_INTERVAL_MS);
        continue;
      }

      const stagedSecret = checkStagedSecrets();
      if (stagedSecret) {
        unstagePaths(candidates);
        log(`Publicação bloqueada: possível ${stagedSecret} detectado. Nenhum arquivo foi enviado.`);
        lastFailedFingerprint = current.value;
        lastFailedAt = Date.now();
        await sleep(CHECK_INTERVAL_MS);
        continue;
      }

      if (!stagedNow.length) {
        log("Nenhuma alteração rastreada pronta para commit.");
        await sleep(CHECK_INTERVAL_MS);
        continue;
      }

      const stagedDiffCheck = runGit(["diff", "--cached", "--check"], { allowFailure: true });
      if (stagedDiffCheck.status !== 0) {
        unstagePaths(candidates);
        log(`Publicação bloqueada por problemas no commit: ${(stagedDiffCheck.stdout || stagedDiffCheck.stderr).trim()}`);
        lastFailedFingerprint = current.value;
        lastFailedAt = Date.now();
        await sleep(CHECK_INTERVAL_MS);
        continue;
      }

      commitStaged(candidates);
      pendingPush = true;
      nextPushAt = 0;
    } catch (error) {
      log(`Falha na verificação automática: ${error.message}`);
      nextPushAt = Date.now() + FAILED_CHECK_RETRY_MS;
    }
    await sleep(CHECK_INTERVAL_MS);
  }
}

if (process.argv.includes("--check")) {
  checkOnly().catch((error) => {
    console.error(`[auto-publish] ${error.message}`);
    process.exitCode = 1;
  });
} else {
  acquireLock().then(async (lockPath) => {
    if (!lockPath) return;
    try {
      await watch();
    } finally {
      await unlink(lockPath).catch(() => {});
    }
  }).catch((error) => {
    console.error(`[auto-publish] ${error.message}`);
    process.exitCode = 1;
  });
}
