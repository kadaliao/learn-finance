"""本机免费模型：念一句（Qwen3-TTS）或听写（Whisper）。voice.ts 会调用，一般不用手动跑。
  voice-local.py say <输出.wav> <种子> <说话人> <语气> <文字>     用 $TTS_HOME/venv 的 python
  voice-local.py hear <录音>…                                 用 uvx --from mlx-whisper python，每个录音打印一行"""
import os, subprocess, sys, time

HOME = os.environ.get('TTS_HOME', '/Volumes/Data-External/MacCache/tts')


def wait():
    """这台机器内存小，内存吃紧或别的项目正在录音就排队"""
    for _ in range(400):
        free = int(subprocess.run(['memory_pressure', '-Q'], capture_output=True, text=True).stdout.split()[-1].rstrip('%'))
        other = subprocess.run(['pgrep', '-f', r'python.*(tools/voice/record|allgen|fixgen)\.py'], capture_output=True).returncode == 0
        if free >= 30 and not other:
            return
        time.sleep(3)
    sys.exit('内存一直不够，或别的录音一直没停')


kind, *args = sys.argv[1:]
if kind == 'say':
    out, seed, speaker, style, text = args
    wait()
    import wave
    import mlx.core as mx
    import numpy as np
    from mlx_audio.tts.utils import load
    mx.set_cache_limit(256 << 20)
    model = load(HOME + '/models/Qwen3-TTS-12Hz-1.7B-CustomVoice-8bit')
    mx.random.seed(int(seed))
    parts = list(model.generate_custom_voice(text=text, speaker=speaker, language='Chinese', instruct=style))
    a = np.concatenate([np.array(p.audio, dtype=np.float32).reshape(-1) for p in parts])
    with wave.open(out, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(parts[0].sample_rate)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype('<i2').tobytes())
else:
    import mlx_whisper
    for f in args:
        r = mlx_whisper.transcribe(f, path_or_hf_repo='mlx-community/whisper-large-v3-turbo', language='zh', initial_prompt='以下是普通话的句子。')
        print('听到\t' + r['text'].strip().replace('\n', ' '), flush=True)
