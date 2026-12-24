#!/bin/bash
# Double-click to play on macOS (also runs on Linux: ./play-mac.command)
cd "$(dirname "$0")" || exit 1

fail() { echo "$1"; read -r -p "Press Enter to close."; exit 1; }

open_game() {
  echo "Opening $1"
  [ -n "$NO_BROWSER" ] && return
  if command -v open >/dev/null; then open "$1"; else xdg-open "$1"; fi
}

# On a Mac without Apple's command line tools, this pops up Apple's installer.
python3 -c "" 2>/dev/null || fail "Python 3 is needed. Accept the install popup, or get it from https://www.python.org/downloads/ - then run this again."

# Stay on port 8000 when possible: saved games belong to the address they were made on.
for port in 8000 8001 8002 8003 8004 8005; do
  url="http://localhost:$port/"
  if curl -s --max-time 2 "$url" | grep -q "<title>ASCII Engine</title>"; then
    echo "The game is already running."
    open_game "$url"
    exit 0
  fi
  # Something else is using this port, try the next one
  python3 -c "import socket; socket.create_connection(('localhost', $port), 1)" 2>/dev/null && continue

  # The default queue of 5 connections drops files, since the game loads about 40 at once
  python3 -c "
import http.server as h
h.ThreadingHTTPServer.request_queue_size = 128
h.ThreadingHTTPServer(('127.0.0.1', $port), h.SimpleHTTPRequestHandler).serve_forever()
" >/dev/null 2>&1 &
  server=$!
  trap 'kill $server 2>/dev/null' EXIT
  trap 'exit 0' INT TERM HUP

  for _ in {1..50}; do
    kill -0 $server 2>/dev/null || break
    if curl -s --max-time 1 "$url" >/dev/null; then
      [ "$port" = 8000 ] || echo "Note: port 8000 is busy, so saves made on port 8000 won't show up."
      open_game "$url"
      echo "Keep this window open while you play. Press Ctrl+C to stop."
      wait $server
      exit 0
    fi
    sleep 0.1
  done
  kill $server 2>/dev/null
done
fail "Could not start the server: ports 8000-8005 are all busy."
