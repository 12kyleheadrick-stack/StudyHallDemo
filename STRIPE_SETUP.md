# StudyMeadow Stripe setup for Kyle

Sales stay off. No extra spending is approved. Do not enable AI, paid options, a public portal link, new infrastructure or live sales. The existing sandbox is separate. The free fallback is local testing with synthetic responses.

## Check the target first

1. Open PowerShell. Work from C:\Coding with an explicit path to the reviewed checkout. Update the path below if the checkout moves. Use npx.cmd in PowerShell if it blocks npx.ps1.
2. Check the account and existing Worker names before writing. Stop if either target is missing or unexpected. A secret put creates and deploys a Worker version, so coordinate it with the release. Never create a new Worker at a prompt.

```powershell
Set-Location C:\Coding
$repo = 'C:\workspace\MeadowStripe'
$test = Join-Path $repo 'wrangler.test.toml'
$prod = Join-Path $repo 'wrangler.toml'
Select-String -Path $test,$prod -Pattern '^(name|SALES_ENABLED|STRIPE_PRICE_ID) ='
npx wrangler whoami
npx wrangler secret list --config $test
```

Expect studymeadow-test for sandbox and studyhall-youtube-proxy with SALES_ENABLED false for production. The test config allows simulated purchases. Never mix keys, signing secrets, price IDs or destinations between modes. Keep any existing working sandbox secrets. Never paste secrets into chat, a command line, files, Git or browser code.

## Sandbox first

1. Select the existing sandbox in Stripe Dashboard. Verify the recurring monthly USD 4.99 price matches STRIPE_PRICE_ID in wrangler.test.toml. Verify Managed Payments, exclusive tax and cancellation at period end.
2. In Developers or Workbench, open API keys, then Create restricted key for your own integration. Name it StudyMeadow sandbox. Grant write for Checkout Sessions, Subscriptions and Customer portal, read for Invoices, Payment Intents, Charges, Disputes and Prices. Verify invoice payments can be read. Leave unrelated permissions off. Store the new test secret securely in a password manager.
3. In Workbench > Webhooks, select the existing destination or create one for your account with snapshot events. Use https://studymeadow-test.12kyleheadrick.workers.dev/stripe/webhook and API version 2025-03-31.basil where available. Subscribe to the following events.

```
checkout.session.completed
checkout.session.expired
customer.subscription.created
customer.subscription.updated
customer.subscription.deleted
invoice.paid
invoice.payment_failed
charge.refunded
charge.dispute.created
charge.dispute.updated
charge.dispute.closed
```

4. Open that destination and reveal its signing secret. Use the destination secret, never a Stripe CLI forwarding secret. For initial setup only, run each command separately and paste the corresponding value only at Wrangler's hidden prompt.

```powershell
npx wrangler secret put STRIPE_KEY --config $test
npx wrangler secret put STRIPE_WEBHOOK_SECRET --config $test
npx wrangler secret list --config $test
```

5. Verify names only. Use a verified fictional account at https://studymeadow-test.12kyleheadrick.workers.dev. Buy Premium only if Checkout clearly shows test mode, using Stripe's 4242 test card, a future date, fictional name and test address. Check the webhook delivery log for 2xx and a paid invoice. Verify membership and 20 available plans. Change card opens the full portal. Cancel at period end, return and refresh. Expect renewal off and paid access through the paid date. Verify access ends after that date with no new invoice paid. A refresh also queries Stripe, so it alone does not prove webhook delivery.
6. The practice page exercises the deployed Worker. The app tests simulate Settings with ?flag=billing:on and fake network responses. Do not point production at the sandbox or use a real card. The trial is local to the Worker ledger, once per eligible account, 7 days and 3 plans, with no payment method or automatic conversion.

Before launch, review account deletion and cancellation together, give advance notice of privacy changes and approve final terms. Deploy the reviewed Worker before enabling any app flags. Check canManage and portal access for existing accounts. Keep management available if reading is disabled.

## Portal terms and later live credentials

After the Pages PR is approved, merged and published, verify https://studymeadow.app/terms.html opens and says it has not been reviewed by a lawyer. In each Stripe environment open Settings > Billing > Customer portal, select the default configuration, set Terms of service link to that URL and keep https://studymeadow.app/privacy.html for privacy. Save and verify both links in a sandbox portal session. Keep the public login link inactive. The app requests a short-lived portal session for the signed-in member.

Only after sandbox validation and separate release clearance, repeat steps 2 through 4 in live mode with a fresh restricted key and a separate destination at https://studyhall-youtube-proxy.12kyleheadrick.workers.dev/stripe/webhook. Use the following commands instead. Verify the account again. Keep SALES_ENABLED false and leave the live price unset until a reviewed release. A product ID is different from a recurring price ID.

```powershell
npx wrangler secret list --config $prod
npx wrangler secret put STRIPE_KEY --config $prod
npx wrangler secret put STRIPE_WEBHOOK_SECRET --config $prod
npx wrangler secret list --config $prod
```

No deployment or launch command is part of this checklist. Keep billing and aiPlans off by default. To end a local preview use ?flag=billing:default. Roll back UI changes through a revert PR. Preserve the ledger and keep billing support available for existing subscriptions.

References: [Stripe keys](https://docs.stripe.com/keys), [webhooks](https://docs.stripe.com/webhooks), [portal](https://docs.stripe.com/customer-management/configure-portal), [Managed Payments](https://docs.stripe.com/payments/managed-payments), [Wrangler secrets](https://developers.cloudflare.com/workers/configuration/secrets/).
