# Demo recording for pi-buddy. Re-record with:
#
#   ./media/record.sh
#
# Deliberately makes no model calls: the header, widget and settings UI all
# render at session start, and the state animation is driven by media/states.ts.
# The recording runs against a throwaway agent directory (see record.sh) so the
# frames show only this extension, not whatever else is installed locally.

Output media/demo.gif

Set FontSize 16
Set Width 1000
Set Height 560
Set Padding 20
Set Theme "nord"
Set TypingSpeed 55ms
Set Framerate 24
Set WindowBar Colorful
Set BorderRadius 10

Hide
Type "cd ${PI_BUDDY_REPO} && clear" Enter
Sleep 1s
Show

# --- how the buddy reacts to what the agent is doing ---
Type "node media/states.ts"
Enter
Sleep 11500ms

Type "clear"
Enter
Sleep 800ms

# --- the real extension inside pi ---
Type "pi -e ."
Enter
Sleep 5s

Type "/buddy align left"
Enter
Sleep 3s

Type "/buddy place above"
Enter
Sleep 3s

Type "/buddy config"
Enter
Sleep 2s
Down
Sleep 800ms
Enter
Sleep 2s
Escape
Sleep 1500ms

Type "/buddy reset"
Enter
Sleep 3s

Hide
Ctrl+C
Sleep 500ms
Ctrl+C
Sleep 1s
