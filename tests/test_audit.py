import importlib.util
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch
from PIL import Image

BASE=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('reel_audit',BASE/'scripts'/'audit_project.py')
audit_module=importlib.util.module_from_spec(spec);spec.loader.exec_module(audit_module)

class AuditTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.root=Path(self.tmp.name);self.public=self.root/'public';self.public.mkdir()
        shutil.copy2(BASE/'assets/starter/public/assets/fonts/Alexandria-Variable.ttf',self.public/'font.ttf')
        (self.public/'talk.mp4').write_bytes(b'mocked-media')
        (self.public/'stock.mp4').write_bytes(b'mocked-stock')
        self.photos=[]
        for i in range(5):
            Image.new('RGB',(20,20),(i*40,40,80)).save(self.public/f'p{i}.png')
            self.photos.append({'src':f'p{i}.png','x':80+i*175,'y':1100,'width':160,'height':160})
        self.project={'schemaVersion':1,'status':'ready','durationSeconds':30,'fps':30,'width':1080,'height':1920,
            'language':'en','direction':'ltr','font':{'family':'Test','src':'font.ttf'},
            'speaker':{'src':'talk.mp4','avatar':{'x':64,'y':112,'size':300}},
            'captions':[{'text':'Wealth','startMs':0,'endMs':29000}],
            'scenes':[{'id':'test','start':0,'end':30,'presenter':'avatar','kind':'title','title':'Wealth','photos':self.photos,'footage':{'src':'stock.mp4'}}],
            'cover':{'title':'Wealth'},'paperBreaks':[1],'sounds':[]}
        self.ff=patch.object(audit_module.subprocess,'run',return_value=subprocess.CompletedProcess([],0,json.dumps({'streams':[{'codec_type':'video'},{'codec_type':'audio'}],'format':{'duration':'40'}}),''));self.ff.start()
    def tearDown(self):self.ff.stop();self.tmp.cleanup()
    def run_audit(self):
        path=self.root/'project.json';path.write_text(json.dumps(self.project),encoding='utf-8');return audit_module.audit(path)
    def test_valid_configuration_reports_candidates_and_no_claim_of_playback(self):
        result=self.run_audit();self.assertTrue(result['pass'],result['errors']);self.assertEqual(result['windows'][0]['uniquePhotos'],5);self.assertTrue(result['limits'])
    def test_duplicate_photo_bytes_do_not_satisfy_distinct_image_target(self):
        for i in range(1,5):shutil.copyfile(self.public/'p0.png',self.public/f'p{i}.png')
        result=self.run_audit();self.assertFalse(result['pass']);self.assertEqual(result['windows'][0]['uniquePhotos'],1)
    def test_full_presenter_hidden_photos_not_counted(self):
        self.project['scenes'][0]['presenter']='full';result=self.run_audit();self.assertEqual(result['windows'][0]['uniquePhotos'],0);self.assertEqual(result['windows'][0]['uniqueVideos'],0)
    def test_tail_window_is_audited_and_old_30_second_assumption_rejected(self):
        self.project['durationSeconds']=35.6;result=self.run_audit();self.assertEqual(len(result['windows']),2);self.assertEqual(result['windows'][1]['end'],35.6);self.assertFalse(result['pass'])
    def test_chinese_arabic_residue_and_missing_font_glyphs_fail(self):
        self.project['language']='zh-CN';self.project['cover']['title']='财富 ثروة';result=self.run_audit();self.assertFalse(result['pass']);self.assertTrue(any('still contains Arabic' in x for x in result['errors']));self.assertTrue(any('Font missing' in x for x in result['errors']))
    def test_path_escape_and_draft_are_not_publishable(self):
        self.project['speaker']['src']='../private.mp4';self.project['status']='draft';result=self.run_audit();self.assertFalse(result['pass']);self.assertTrue(any('escapes public' in x for x in result['errors']));self.assertTrue(any('draft' in x for x in result['errors']))

if __name__=='__main__':unittest.main()
