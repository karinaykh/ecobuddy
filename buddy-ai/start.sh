#!/bin/sh
# Starts Buddy's AI. Stops an older copy first, and restarts by itself when these files change.
cd "$(dirname "$0")" || exit 1
PORT="${BUDDY_PORT:-8790}"
for pid in $(lsof -nP -tiTCP:"$PORT" -sTCP:LISTEN); do
  case "$(ps -o command= -p "$pid")" in
    *server.mjs*)
      # A copy started by this script has a helper that would start it again, so stop that first.
      parent=$(ps -o ppid= -p "$pid" | tr -d ' ')
      case "$(ps -o command= -p "$parent")" in *--watch-path*server.mjs*) kill "$parent" ;; esac
      kill "$pid" 2>/dev/null
      echo "Stopped the old Buddy." ;;
    *) echo "Another program is using port $PORT. Close it, then try again."; exit 1 ;;
  esac
done
sleep 1
exec node --watch-preserve-output --watch-path=./server.mjs --watch-path=./engine.js --watch-path=./places.js --watch-path=./prompt.md --watch-path=./knowledge.json --watch-path=./official.json server.mjs
