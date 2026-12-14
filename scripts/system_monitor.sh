#!/bin/bash
# Monitoring sederhana Linux EC2 untuk dokumentasi Tugas 11.
set -euo pipefail
LOG_DIR="${HOME}/travel-budget-logs"
mkdir -p "$LOG_DIR"
LOG_FILE="$LOG_DIR/system-monitor.log"

{
  echo "=========================================="
  echo "Travel Budget EC2 System Monitor"
  echo "Timestamp : $(date '+%Y-%m-%d %H:%M:%S %Z')"
  echo "Hostname  : $(hostname)"
  echo "Uptime    : $(uptime -p)"
  echo
  echo "[CPU / Load]"
  uptime
  echo
  echo "[Memory]"
  free -h
  echo
  echo "[Disk]"
  df -h /
  echo
  echo "[Top Processes]"
  ps -eo pid,comm,%cpu,%mem --sort=-%cpu | head -n 6
  echo
} | tee -a "$LOG_FILE"

echo "Log tersimpan di: $LOG_FILE"
