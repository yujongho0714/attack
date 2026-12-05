@echo off
chcp 65001 >nul
echo [1/3] ffmpeg 설치
winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements
echo [2/3] 파이썬 설치
winget install -e --id Python.Python.3.12 --accept-source-agreements --accept-package-agreements
echo [3/3] 파이썬 도구 설치
py -m pip install --upgrade pillow numpy
echo 끝! 창을 닫고 새로 열어 주세요.
pause
