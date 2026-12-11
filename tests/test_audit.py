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
            'scenes':[{'id':'intro','start':0,'end':6,'presenter':'full','kind':'title','title':'Wealth'},
                      {'id':'test','start':6,'end':30,'presenter':'avatar','kind':'title','title':'Wealth','photos':self.photos,'footage':{'src':'stock.mp4'}}],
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
        self.project['scenes'][1]['presenter']='full';result=self.run_audit();self.assertEqual(result['windows'][0]['uniquePhotos'],0);self.assertEqual(result['windows'][0]['uniqueVideos'],0)
    def test_tail_window_is_audited_and_old_30_second_assumption_rejected(self):
        self.project['durationSeconds']=35.6;result=self.run_audit();self.assertEqual(len(result['windows']),2);self.assertEqual(result['windows'][1]['end'],35.6);self.assertFalse(result['pass'])
    def test_chinese_arabic_residue_and_missing_font_glyphs_fail(self):
        self.project['language']='zh-CN';self.project['cover']['title']='财富 ثروة';result=self.run_audit();self.assertFalse(result['pass']);self.assertTrue(any('still contains Arabic' in x for x in result['errors']));self.assertTrue(any('Font missing' in x for x in result['errors']))
    def test_path_escape_and_draft_are_not_publishable(self):
        self.project['speaker']['src']='../private.mp4';self.project['status']='draft';result=self.run_audit();self.assertFalse(result['pass']);self.assertTrue(any('escapes public' in x for x in result['errors']));self.assertTrue(any('draft' in x for x in result['errors']))
    def split_at(self,seconds):
        self.project['scenes'][0]['end']=seconds;self.project['scenes'][1]['start']=seconds
    def emoji(self,identity,src='p0.png'):
        return {'identity':identity,'src':src,'x':100,'y':650,'size':130,'at':.5}
    def test_exact_five_second_full_run_fails(self):
        self.split_at(5)
        result=self.run_audit();self.assertFalse(result['pass']);self.assertTrue(any('strictly greater than 5s' in x for x in result['errors']))
    def test_five_seconds_plus_one_frame_full_run_passes(self):
        self.split_at(151/30)
        result=self.run_audit();self.assertTrue(result['pass'],result['errors']);self.assertEqual(result['presenterRuns'][0]['stableFrames'],151)
    def test_avatar_duration_excludes_eighteen_transition_frames(self):
        # Exactly 150 stable frames after the layout transition still fails.
        for stable,expected in ((150,False),(151,True)):
            self.split_at((900-18-stable)/30)
            result=self.run_audit();self.assertEqual(result['pass'],expected,result['errors']);self.assertEqual(result['presenterRuns'][-1]['stableFrames'],stable)
    def test_initial_avatar_also_has_transition_frames(self):
        errors=[]
        runs=audit_module.presenter_runs([{'start':0,'end':5.6,'presenter':'avatar'}],5.6,30,errors.append)
        self.assertEqual(runs[0]['transitionFrames'],18);self.assertTrue(errors)
    def test_adjacent_same_layout_scenes_are_merged(self):
        self.project['scenes'][0]['end']=3
        self.project['scenes'].insert(1,{'id':'continued','start':3,'end':6,'presenter':'full','kind':'title','title':'Continued'})
        result=self.run_audit();self.assertTrue(result['pass'],result['errors']);self.assertEqual(len(result['presenterRuns']),2);self.assertEqual(result['presenterRuns'][0]['stableFrames'],180)
    def test_short_final_layout_run_fails(self):
        self.project['scenes'][1]['end']=27
        self.project['scenes'].append({'id':'ending','start':27,'end':30,'presenter':'full','kind':'title','title':'End'})
        result=self.run_audit();self.assertFalse(result['pass']);self.assertEqual(result['presenterRuns'][-1]['stableFrames'],90)
    def test_avatar_to_full_is_cut_without_transition_frames(self):
        runs=[];errors=[]
        scenes=[{'start':0,'end':6,'presenter':'full'},{'start':6,'end':13,'presenter':'avatar'},{'start':13,'end':18.1,'presenter':'full'}]
        runs=audit_module.presenter_runs(scenes,18.1,30,errors.append)
        self.assertFalse(errors,errors);self.assertEqual([r['transitionFrames'] for r in runs],[0,18,0]);self.assertEqual(runs[-1]['stableFrames'],153)
    def test_head_middle_and_tail_gaps_are_not_silently_accepted(self):
        for which in ('head','middle','tail'):
            with self.subTest(which=which):
                self.project['scenes'][0].update(start=0,end=6);self.project['scenes'][1].update(start=6,end=30)
                if which=='head':self.project['scenes'][0]['start']=1
                if which=='middle':self.project['scenes'][1]['start']=7
                if which=='tail':self.project['scenes'][1]['end']=29
                result=self.run_audit();self.assertFalse(result['pass']);self.assertTrue(any('timeline gap' in x for x in result['errors']))
    def test_same_emoji_different_filenames_and_identity_spelling_fails(self):
        self.project['scenes'][1]['emoji']=[self.emoji('U+1F4C8-FE0F'),self.emoji('📈','p1.png')]
        result=self.run_audit();self.assertFalse(result['pass']);self.assertTrue(any('repeated Emoji' in x for x in result['errors']));self.assertEqual([x['identity'] for x in result['emojiUsage']],['1f4c8','1f4c8'])
    def test_same_bytes_with_different_identity_and_path_fails(self):
        shutil.copy2(self.public/'p0.png',self.public/'renamed.png')
        self.project['scenes'][1]['emoji']=[self.emoji('1f4c8'),self.emoji('custom:other','renamed.png')]
        result=self.run_audit();self.assertFalse(result['pass']);self.assertTrue(any('repeated Emoji' in x for x in result['errors']))
    def test_same_src_different_identity_fails(self):
        self.project['scenes'][1]['emoji']=[self.emoji('1f4c8'),self.emoji('custom:other')]
        result=self.run_audit();self.assertFalse(result['pass']);self.assertTrue(any('repeated Emoji' in x for x in result['errors']))
    def test_emoji_identity_required(self):
        item=self.emoji('1f4c8');del item['identity'];self.project['scenes'][1]['emoji']=[item]
        result=self.run_audit();self.assertFalse(result['pass']);self.assertTrue(any('stable identity' in x for x in result['errors']))
    def test_different_emoji_once_each_passes(self):
        self.project['scenes'][0]['emoji']=[self.emoji('1f911')]
        self.project['scenes'][1]['emoji']=[self.emoji('1f4c8','p1.png')]
        result=self.run_audit();self.assertTrue(result['pass'],result['errors']);self.assertEqual(len(result['emojiUsage']),2)
    def test_identity_keeps_zwj_and_skin_tone_sequences(self):
        self.assertEqual(audit_module.emoji_identity('👩🏽‍💻'),audit_module.emoji_identity('1F469_1F3FD_200D_1F4BB'))

if __name__=='__main__':unittest.main()
