import importlib.util
from pathlib import Path
import unittest

ROOT=Path(__file__).resolve().parents[1]
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,path); module=importlib.util.module_from_spec(spec); spec.loader.exec_module(module); return module
asr=load('reel_asr',ROOT/'scripts'/'transcribe_video.py')
captions=load('reel_captions_test_asr',ROOT/'scripts'/'captions.py')

class TranscriptionTests(unittest.TestCase):
    def test_small_jitter_and_clipping_produce_valid_srt(self):
        data={'text':'one two three','language':'English','words':[
            {'word':'one','start':0,'end':.9},
            {'word':'two','start':.8,'end':1.2},
            {'word':'three','start':.75,'end':2.4}]}
        _,words,_=asr.normalized(data,'groq',2)
        self.assertEqual(words[-1]['start'],.8)
        self.assertEqual(words[-1]['end'],2)
        parsed=captions.parse_srt(asr.render_srt(words))
        captions.validate(parsed,duration_ms=2000)
        self.assertEqual(parsed[-1]['endMs'],2000)

    def test_large_regression_is_rejected(self):
        data={'text':'one two','words':[{'word':'one','start':2,'end':3},{'word':'two','start':.5,'end':1}]}
        with self.assertRaises(RuntimeError): asr.normalized(data,'groq',4)

    def test_empty_provider_result_is_not_success(self):
        with self.assertRaises(RuntimeError): asr.normalized({'text':'','words':[]},'groq',3)

    def test_deepgram_words_are_accepted(self):
        data={'results':{'channels':[{'detected_language':'ar','alternatives':[{'transcript':'مرحبا','words':[{'word':'مرحبا','start':.1,'end':.5}]}]}]}}
        transcript,words,language=asr.normalized(data,'deepgram',1)
        self.assertEqual((transcript,language),('مرحبا','ar'))
        self.assertEqual(len(captions.parse_srt(asr.render_srt(words))),1)

if __name__=='__main__': unittest.main()
