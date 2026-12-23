import test from 'node:test';
import assert from 'node:assert/strict';
import {wifiCode} from '../src/wifi.js';

test('a Wi-Fi code keeps every character of the name and password',()=>{
  assert.equal(wifiCode({name:'Smith Family',password:'basketball2024'},'3f9a'),'WIFI:S:Smith Family;P:basketball2024;F:3f9a;;');
  assert.equal(wifiCode({name:'Sam;s "5G"',password:'a:b\\c;d,2'}),'WIFI:S:Sam\\;s \\"5G\\";P:a\\:b\\\\c\\;d\\,2;;');
  assert.equal(wifiCode({name:'Open',hidden:true}),'WIFI:S:Open;H:true;;');
});
