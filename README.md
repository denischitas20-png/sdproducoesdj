# Sdproducoesdj

refaz 100% site inteiro html ta mt feio fundo etc mt azul fundo refaz tudo sem apagar nada pfv

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://sdproducoesdj.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2292183f-7c92-4fd2-ba58-2a845261d33b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Contact form email

The homepage contact form uses the `contact-email` Supabase Edge Function and Resend. Deploy the function from `supabase/functions/contact-email` and add `RESEND_API_KEY` to the Supabase/Lovable project secrets. Set `CONTACT_EMAIL_FROM` to a sender verified with Resend; `CONTACT_EMAIL_TO` is optional and defaults to `starafonsorp@gmail.com`. Never commit provider keys.
