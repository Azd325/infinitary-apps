# What Infinitary adds to electron-builder's installer (electron-builder.win.yml,
# docs/alpha.md, "While an update installs").
#
# The installer holds one file open beside the install folder from before it
# ends the running copy until every file of the new one is written, and lets
# it go before it opens the app. The app's entry reads that (src/main/start.ts):
# while the file is held it says an update is being installed and loads
# nothing. Windows closes the file with the installer, so one that was stopped
# holds nothing back. ".installing" is INSTALLER_HOLD_SUFFIX in
# src/core/update/windowsInstalling.ts.
#
# The uninstaller compiles this file too and runs neither macro, and a
# variable it never reads is a warning, which fails the build.
!ifndef BUILD_UNINSTALLER
  Var installingHold
!endif

!macro customInit
  CreateDirectory "$INSTDIR"
  ClearErrors
  FileOpen $installingHold "$INSTDIR.installing" w
  ${If} ${Errors}
    StrCpy $installingHold ""
    ClearErrors
  ${EndIf}
!macroend

!macro customInstall
  ${If} $installingHold != ""
    FileClose $installingHold
    StrCpy $installingHold ""
    Delete "$INSTDIR.installing"
    ClearErrors
  ${EndIf}
!macroend
