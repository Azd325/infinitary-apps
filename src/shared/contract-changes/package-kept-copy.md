A Linux package worker that can run an AppImage on trial says `canKeepCopy: true` beside `systemPackage` in its hello.
A Linux worker running the AppImage kept for its home says `keepsOwnCopy: true`, which the home includes in its Devices list.
An older home ignores these hello fields and retains its package routes; a view without the change gets the device list without `keepsOwnCopy`.
