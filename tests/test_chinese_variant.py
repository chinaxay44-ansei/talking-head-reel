import importlib.util
from pathlib import Path
import unittest

path=Path(__file__).resolve().parents[1]/'scripts'/'chinese_variant.py'
spec=importlib.util.spec_from_file_location('zh_variant',path)
variant=importlib.util.module_from_spec(spec); spec.loader.exec_module(variant)

class ChineseVariantTest(unittest.TestCase):
    def setUp(self):
        self.project={'durationSeconds':5,'language':'ar','direction':'rtl','status':'ready','outputName':'source',
                      'cover':{'title':'ثروة'},'scenes':[{'title':'دخل','items':[{'label':'أصول'}],
                      'photos':[{'label':'ديون'}]}],'speaker':{'src':'assets/talk.mp4'}}
        self.mapping={'cover.title':'财富','scenes.0.title':'收入','scenes.0.items.0.label':'资产','scenes.0.photos.0.label':'负债'}
        self.srt=[{'text':'这是中文','startMs':0,'endMs':2000,'timestampMs':None,'confidence':None}]

    def test_translation_preserves_source_and_sets_chinese_draft(self):
        p=variant.create(self.project,self.mapping,self.srt,5)
        self.assertEqual((p['language'],p['direction'],p['status']),('zh-CN','ltr','draft'))
        self.assertEqual(p['scenes'][0]['items'][0]['label'],'资产')
        self.assertEqual(p['speaker'],self.project['speaker'])
        self.assertEqual(self.project['cover']['title'],'ثروة')

    def test_missing_or_stale_field_rejected(self):
        missing=dict(self.mapping); missing.pop('cover.title')
        with self.assertRaises(ValueError): variant.create(self.project,missing,self.srt,5)
        stale=dict(self.mapping,extra='额外')
        with self.assertRaises(ValueError): variant.create(self.project,stale,self.srt,5)

    def test_invalid_subtitle_timing_rejected(self):
        self.srt[0]['endMs']=6000
        with self.assertRaises(ValueError): variant.create(self.project,self.mapping,self.srt,5)

if __name__=='__main__': unittest.main()
