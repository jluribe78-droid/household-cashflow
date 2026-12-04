# Private budget sync

GitHub Pages serves the app. Supabase stores one budget for one authorized account. The app remains browser-local until sync is configured in `v2-d/sync-config.mjs`.

1. Create a Supabase project, disable public sign-ups, and create the owner account under Authentication → Users.
2. Apply the SQL migration. In the SQL editor, insert the owner’s Auth user UUID into `private.budget_owner (user_id)`. The table accepts one owner. Keep the UUID and all budget data outside Git.
3. Set the project URL and publishable key in `v2-d/sync-config.mjs`. Use the publishable key only. Keep database credentials and server keys outside Git.
4. Verify that signed-out requests and a different account cannot read or write a budget. Verify that a second browser receives edits, and that an offline device with conflicting edits gets a choice before replacing either copy.
5. Sign in on the device holding the current budget, then select **Upload budget**. On another device, sign in with the same account to open the online budget.

Keep JSON exports for recovery. Signed-out users can still use the local-only app. Signing out leaves the device’s local copy in place.
