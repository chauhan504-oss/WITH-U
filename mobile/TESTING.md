# WITH U manual test checklist

Do not distribute a public APK or submit the app to either store until these checks are completed.

## Test accounts and profile setup
- [ ] Create two separate Firebase accounts using different email addresses.
- [ ] Verify both email addresses before onboarding.
- [ ] Complete each onboarding flow with an adult date of birth, required profile details, at least three photos, and at least one connection intention.
- [ ] Confirm neither profile appears in Discover before the member opts in.
- [ ] Tap **Start discovering** on both accounts and confirm each profile can see the other.

## Discovery and matching
- [ ] Account A passes Account B. Confirm no match is created.
- [ ] Account A likes Account B. Confirm no match is created until B likes A.
- [ ] Account B likes Account A. Confirm a mutual match is created and appears for both members.
- [ ] Confirm each member can open the correct match and profile summary.
- [ ] Confirm a member cannot like another profile until their own profile is published.
- [ ] Confirm a member cannot like themselves or a profile that is no longer published.

## Chat
- [ ] Send a message from A to B and confirm it is saved.
- [ ] Open the same conversation from B and refresh messages; confirm the message appears.
- [ ] Reply from B and refresh from A.
- [ ] Confirm messages are available only to the two matched members.
- [ ] Confirm a non-member cannot open another member's match ID.
- [ ] Confirm blocked members cannot continue the conversation.

## Safety
- [ ] Block a member and confirm the match disappears for both sides and new discovery is prevented.
- [ ] Attempt to open the removed conversation after blocking; it should be rejected.
- [ ] Submit a report with a reason and confirm it is stored for moderation review.
- [ ] Confirm direct anonymous/authenticated Data API access to matching tables is denied.
- [ ] Confirm an unverified Firebase account cannot call the matching/discovery workflows.

## Privacy and account lifecycle
- [ ] Turn Discover off and confirm the profile no longer appears to other members.
- [ ] Edit a published profile and confirm it is unpublished before editing.
- [ ] Confirm public profile fields never include email or full date of birth.
- [ ] Test photo upload limits, invalid file types, and photo ownership checks.
- [ ] Delete one of a member's photos; confirm it disappears from Storage and Firestore and the profile is unpublished for review.
- [ ] Confirm the app prevents deleting below the required three-photo minimum.
- [ ] Using a disposable test account only, reauthenticate and delete the account within five minutes; confirm the backend rejects a stale-auth token and accepts a recent reauthentication.
- [ ] Confirm account deletion removes its Discover entry, likes, passes, matches, messages, blocks, reports, and every Storage photo (including when the account has more than 1,000 photos).
- [ ] Confirm a wrong password or expired session does not start account deletion.
- [ ] Confirm account deletion does not affect the other member's unrelated profile or conversations.

## Device and release checks
- [ ] Test on a physical Android device, including slow network and app restart.
- [ ] Test on a physical iPhone, including photo library permission behavior.
- [ ] Test keyboard behavior, scrolling, loading states, and network errors on both platforms.
- [ ] Confirm push notifications, privacy/terms, support contact, moderation operations, store listing, and age rating before public launch.

The current chat refresh is manual; this checklist does not assume realtime delivery or push notifications.
