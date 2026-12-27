import assert from 'node:assert/strict';
import test from 'node:test';
import { hinglishWord, mayBecome, soundsRight } from './hinglish.js';
import { compareTyping, prepareTarget } from './scoring.js';

const ACCEPTED = {
  में: 'mein me men', है: 'hai he', हैं: 'hain hai', यह: 'yah yeh ye', वह: 'vah woh wo', नहीं: 'nahi nahin nahee',
  ताजमहल: 'tajmahal taajmahal taj​mahal'.replace(/\u200b/gu, '') + ' tajmehal', यमुना: 'yamuna yamunaa', नदी: 'nadi nadee', किनारे: 'kinare kinaare',
  हुआ: 'hua huaa huwa', गया: 'gaya gayaa', गई: 'gai gayi', गए: 'gae gaye', किया: 'kiya kia', लिए: 'liye lie', भारत: 'bharat bhaarat',
  शहर: 'shahar shehar', पहले: 'pahle pehle', बड़ा: 'bada bara badaa', लड़की: 'ladki larki', पढ़ना: 'padhna parhna', स्वतंत्रता: 'svatantrata swatantrata',
  योग: 'yog yoga', मित्र: 'mitra', राज्य: 'rajya raajya', विज्ञान: 'vigyan vigyaan', क्षेत्र: 'kshetra', छोटा: 'chhota chota', मुंबई: 'mumbai',
  अंग्रेज़ी: 'angrezi angreji', फूल: 'phool ful phul', पानी: 'pani paani panee', सफेद: 'safed saphed', बनाया: 'banaya banaayaa', 'है।': 'hai. hai|', '१९४७': '1947',
  इतिहास: 'itihas itihaas', प्रधानमंत्री: 'pradhanmantri pradhaanmantree', कमल: 'kamal', उनका: 'unka unkaa', बदलता: 'badalta', संगमरमर: 'sangmarmar sangamarmar',
};
test('Hinglish accepts the usual spellings of a word', () => {
  for (const [word, list] of Object.entries(ACCEPTED)) for (const typed of list.split(' ')) assert.ok(soundsRight(typed, hinglishWord(word)), word + ' should accept ' + typed + ', keys ' + hinglishWord(word).keys + ', guide ' + hinglishWord(word).guide);
});
test('Hinglish rejects other words', () => {
  for (const [word, typed] of [['था', 'thi'], ['की', 'ka'], ['के', 'ko'], ['नदी', 'nada'], ['भारत', 'barat'], ['कमल', 'kamla'], ['है।', 'hai'], ['पानी', 'rani']]) assert.ok(!soundsRight(typed, hinglishWord(word)), word + ' should not accept ' + typed);
});
test('a correct spelling is never marked wrong on the way', () => {
  for (const [word, list] of Object.entries(ACCEPTED)) for (const typed of list.split(' ')) for (let end = 1; end < typed.length; end += 1) assert.ok(mayBecome(typed.slice(0, end), hinglishWord(word)), word + ': ' + typed.slice(0, end));
});
test('its own suggested spelling always scores full marks', () => {
  const text = 'ताजमहल आगरा में यमुना नदी के किनारे बना हुआ है। शाहजहाँ ने अपनी पत्नी की याद में यह मकबरा बनवाया था।';
  const target = prepareTarget(text, 'hinglish', 'hi-IN');
  const perfect = compareTyping(target.map((word) => word.guide).join(' '), target, 'hinglish', 'hi-IN');
  assert.equal(perfect.errors, 0);
  assert.equal(perfect.complete, true);
  const slip = compareTyping('taajmahal agra me yamuna nada ke ', target, 'hinglish', 'hi-IN');
  assert.equal(slip.errors, 1);
  assert.deepEqual(slip.marks.slice(0, 6).map((mark) => mark.wrong), [false, false, false, false, true, false]);
});
