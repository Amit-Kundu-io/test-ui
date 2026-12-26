# Beloxresto

The staff login, staff header and default browser icon use public/images/logo.png.
Guest menus use the restaurant name and one logo. Set the logo in Settings > Preferences. If the image is missing or fails to load, the menu uses the Beloxresto logo. The browser title and icon follow the restaurant when its menu loads. The loading screen can reuse branding cached for the same QR for up to seven days.

Run npm ci and npm run build in ui, or deploy the included dist folder. The production API is configured in .env.production. Keep the HTTPS and WSS origins in public/_headers in sync if the API host changes.
