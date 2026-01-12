"""
Video Duration Analyzer
Analyzes all phrase videos and outputs their exact durations
"""

import os
import json
from pathlib import Path

def get_video_duration(video_path):
    """Get video duration using multiple methods"""
    try:
        # Method 1: Try with opencv
        import cv2
        video = cv2.VideoCapture(str(video_path))
        fps = video.get(cv2.CAP_PROP_FPS)
        frame_count = video.get(cv2.CAP_PROP_FRAME_COUNT)
        duration = frame_count / fps if fps > 0 else 0
        video.release()
        return round(duration, 2)
    except Exception as e:
        print(f"  OpenCV failed: {e}")
    
    try:
        # Method 2: Try with moviepy
        from moviepy.editor import VideoFileClip
        clip = VideoFileClip(str(video_path))
        duration = clip.duration
        clip.close()
        return round(duration, 2)
    except Exception as e:
        print(f"  MoviePy failed: {e}")
    
    try:
        # Method 3: Try with ffprobe
        import subprocess
        result = subprocess.run(
            ['ffprobe', '-v', 'error', '-show_entries', 
             'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', 
             str(video_path)],
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT
        )
        duration = float(result.stdout)
        return round(duration, 2)
    except Exception as e:
        print(f"  FFprobe failed: {e}")
    
    return None

def analyze_phrase_videos():
    """Analyze all phrase videos and output durations"""
    
    # Path to phrases folder
    phrases_dir = Path('D:/VoxaSign/frontend/assets/signs/phrases')
    
    if not phrases_dir.exists():
        print(f"❌ Phrases directory not found: {phrases_dir}")
        return
    
    print("🎬 Analyzing Phrase Videos...")
    print("=" * 60)
    
    # Get all video files
    video_files = []
    for ext in ['.mp4', '.webm', '.avi', '.mov']:
        video_files.extend(phrases_dir.glob(f'*{ext}'))
    
    if not video_files:
        print("❌ No video files found in phrases folder")
        return
    
    print(f"Found {len(video_files)} video files\n")
    
    # Analyze each video
    results = {}
    for video_path in sorted(video_files):
        phrase_id = video_path.stem  # Filename without extension
        print(f"📹 Analyzing: {video_path.name}")
        
        duration = get_video_duration(video_path)
        
        if duration:
            results[phrase_id] = duration
            print(f"   ✅ Duration: {duration} seconds\n")
        else:
            print(f"   ❌ Failed to get duration\n")
    
    # Print summary
    print("=" * 60)
    print("📊 SUMMARY - All Phrase Durations:")
    print("=" * 60)
    
    for phrase_id, duration in sorted(results.items()):
        # Convert phrase_id to readable format
        phrase_name = phrase_id.replace('_', ' ').title()
        print(f"{phrase_name:30} → {duration:6.2f} seconds")
    
    print("\n" + "=" * 60)
    print("📋 Copy-Paste Format for sign_schema.json:")
    print("=" * 60)
    
    for phrase_id, duration in sorted(results.items()):
        print(f'"{phrase_id.replace("_", " ")}": {{"duration": {duration}}},')
    
    print("\n" + "=" * 60)
    print("✅ Analysis Complete!")
    print(f"Total videos analyzed: {len(results)}")
    print(f"Shortest: {min(results.values()):.2f}s")
    print(f"Longest: {max(results.values()):.2f}s")
    print(f"Average: {sum(results.values())/len(results):.2f}s")

if __name__ == "__main__":
    analyze_phrase_videos()
