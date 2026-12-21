# BridgeIn on Render

Use the backend repository as a Render Blueprint with [render.yaml](render.yaml).
Review the plan before applying it. Both services must say Free. If your workspace
already uses its free Key Value instance, stop and review capacity before proceeding.

1. Connect the backend repository and select main. The build also reads the public
   BridgeIn-Client main branch. Both repositories must have the deployment changes.
2. Enter the requested secrets only in Render. Use a dedicated free MongoDB Atlas
   database and allow the service's outbound IPs. Avoid demo accounts with public
   passwords. Use a delivery SMTP provider supporting port 2525. The local sandbox
   captures messages without delivering them to users. Supply the Google OAuth,
   Cloudinary and Gemini credentials from accounts with appropriate free quotas.
   Render generates the JWT secrets and provides the internal Redis URL.
3. Add the assigned HTTPS origin to the Google OAuth client's authorized JavaScript
   origins. Check /healthz for 200, reload /login, and test email verification,
   sign-in, uploads and chat in two browsers.
4. Copy the web service deploy hook into the **client** repository's Actions
   secret named RENDER_DEPLOY_HOOK. Never commit it. Run the Deploy BridgeIn client
   workflow once and check the Render event log for the build result.

## Ongoing development

Keep using the existing local Docker Compose setup. Commit and push from Client
and Server independently. Push feature branches while developing. Merging into
main in either repository triggers a combined rebuild. The client workflow only
requests a deployment. Verify completion and the live URL in Render.

Free web services sleep after inactivity, pausing workers. Free Key Value can lose
queued jobs, OTPs and sessions on restart. Temporary uploads are ephemeral.
See [Render free limits](https://render.com/docs/free).
