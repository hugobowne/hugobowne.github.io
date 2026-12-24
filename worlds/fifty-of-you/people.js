// The forty-four people stuck in the airport. Plain data, used by the simulation, the figures and the words.
//
// wave   which hour they turn up in (0-4)
// need   how many minutes of listening before they are really looked after (one minute of night = one second of play)
// loud   0 never asks for anything ... 1 shouts
// gold   carries the airline's gold card
// frail  old, or with a small child, or unwell
// stays  true if they would never walk out into the snow, however long they wait
// say    what they tell whoever sits with them, in order. thanks: what they say once they've been looked after.
// look   how the figure is built (see figures.js)
(function (root) {
const P = [];
const add = (name, wave, need, loud, flags, shout, say, thanks, look) => P.push({
  id: P.length, name, wave, need, loud,
  gold: flags.includes('g') ? 1 : 0, frail: flags.includes('f') ? 1 : 0, stays: flags.includes('s'),
  shout, say, thanks, look });

// ---- 18:00
add('Tomas', 0, 9, .9, 'g', 'Gold card here!',
  ['I\u2019ve got a gold card. Does that still mean anything?', 'I\u2019m meant to land at eight. Forty people, in a room.', 'I\u2019m flying up to let them go. I wanted to do it in person.'],
  'No. You\u2019re right. I\u2019ll ring them tonight.',
  { skin: 1, hair: 'receding', hairC: '#6b5a4a', age: .6, w: 1.12, top: '#3c4a66', style: 'blazer', shirt: '#e9e4da', tie: '#a33b2e', legs: '#2b3246', nose: 1.2, pose: 'stand', prop: 'trolley', brow: .3 });
add('Ines', 0, 10, 0, '', '',
  ['Oh, I\u2019m fine, honestly. See to the others.', 'I\u2019m a nurse. I\u2019m meant to be on at seven.', 'I\u2019ve been awake for thirty hours. I didn\u2019t want to say.'],
  'Just wake me if anything moves.',
  { skin: 3, hair: 'bun', hairC: '#241a18', age: .3, w: .92, female: 1, top: '#7fb0b8', style: 'hoodie', legs: '#33505c', nose: .9, pose: 'bench', slump: .5, tired: 1 });
add('Wen', 0, 11, 0, 'f', '',
  ['My daughter\u2019s program booked it all. I just follow the arrows.', 'It says go to Gate 9. There isn\u2019t a Gate 9.', 'She set it up so she wouldn\u2019t have to ring me.'],
  'You\u2019ll ring her? Tell her the arrows were very good.',
  { skin: 2, hair: 'thin', hairC: '#dcd8d2', age: 1, w: .86, h: .93, top: '#8a6b4f', style: 'cardigan', shirt: '#d9cdb6', legs: '#5b544c', cap: '#5d6a58', nose: .8, eyes: .7, pose: 'stand', prop: 'case', slump: .5 });
add('Dee', 0, 7, .85, 'fs', 'He needs a sandwich!',
  ['He\u2019s four. He\u2019s been so good, and it\u2019s about to stop.', 'His dad\u2019s on the other side. We swap at the airport.', 'If I miss the handover it goes in the log. The lawyers read the log.'],
  'You\u2019ll write down that it snowed? With the time on it?',
  { skin: 5, hair: 'braids', hairC: '#1d1513', age: .25, w: .98, female: 1, top: '#c9573f', style: 'puffer', legs: '#3a3f55', nose: 1, pose: 'stand', kid: { skin: 5, hair: 'afro', hairC: '#1d1513', top: '#5fa3c7', legs: '#324a3c' } });
add('Marcus', 0, 8, .95, 'g', 'Nine times! They\u2019ve moved me nine times!',
  ['My agents rebook me, then someone else\u2019s agents take the seat.', 'I\u2019ve got sixty of them running. I haven\u2019t talked to a person since Monday.', 'You\u2019re the first one. That\u2019s a bit grim, isn\u2019t it?'],
  'I\u2019ll switch them off. All right. I\u2019ll switch half of them off.',
  { skin: 4, hair: 'short', hairC: '#1c1512', age: .15, w: .95, h: 1.04, beard: 'stubble', top: '#d8d3c8', style: 'gilet', shirt: '#59627a', legs: '#262a36', glasses: 'thin', pose: 'stand', prop: 'phone' });
add('Oksana', 0, 9, 0, '', '',
  ['Is it warm enough in here for wood? For the cello, I mean.', 'It\u2019s three hundred years old. It doesn\u2019t like the cold.', 'The orchestra has a recording of me now. I\u2019m there for the bowing.'],
  'By the radiator. Yes. Both of us.',
  { skin: 0, hair: 'long', hairC: '#8c3f22', age: .45, w: .9, h: 1.03, female: 1, top: '#2f5044', style: 'coat', legs: '#25272c', scarf: '#c98b98', nose: 1.15, pose: 'bench', prop: 'cello' });
add('Grant', 0, 6, 1, '', 'Who\u2019s in charge here?',
  ['I want whoever\u2019s in charge.', 'I\u2019m in charge of two hundred people. This would never happen.', 'It happened on Tuesday. That\u2019s why I\u2019m flying back early.'],
  'Right. A chair would be good. Thank you.',
  { skin: 0, hair: 'side', hairC: '#b9b0a4', age: .65, w: 1.24, h: 1.02, top: '#6d3742', style: 'blazer', shirt: '#cfd8e2', legs: '#54504d', nose: 1.25, brow: .7, flush: 1, pose: 'stand', prop: 'case' });
add('Priya', 0, 8, .4, '', 'Excuse me? When you\u2019re free?',
  ['I check other people\u2019s sums for a living. Accounts.', 'The system does the sums now. I check that it checked.', 'I signed off something I hadn\u2019t read. It\u2019s in this bag.'],
  'I\u2019ll read it tonight. I\u2019ve got all night.',
  { skin: 3, hair: 'bob', hairC: '#18120f', age: .4, w: .95, female: 1, top: '#4b6fa6', style: 'coat', shirt: '#f0e7da', legs: '#2c2d3a', glasses: 'round', nose: 1.05, pose: 'sitcase', prop: 'bag' });
add('Abel', 0, 7, .6, '', 'Is anything open? Anything?',
  ['I cook for two hundred a night and I\u2019m eating crisps.', 'My place closes for good on Sunday.', 'I\u2019d like to feed somebody. That\u2019s all. It doesn\u2019t matter who.'],
  'Give me twenty minutes and the key to that kitchen.',
  { skin: 5, hair: 'bald', age: .55, w: 1.2, beard: 'full', hairC: '#3b342f', top: '#efe9dc', style: 'jumper', legs: '#5a6b7d', nose: 1.2, pose: 'stand' });
add('Hana', 0, 10, 0, '', '',
  ['Sorry, am I in the way?', 'I\u2019ve an interview in the morning. With software. It asks, I talk.', 'I practised on another one. It said I was excellent. It says that to everyone.'],
  'That\u2019s the first real question anyone\u2019s asked me.',
  { skin: 1, hair: 'fringe', hairC: '#15100f', age: .1, w: .85, h: .95, female: 1, top: '#e3a4ad', style: 'hoodie', legs: '#4d5a7c', nose: .75, eyes: .85, pose: 'floor', prop: 'rucksack' });
add('Rolf', 0, 8, 0, '', '',
  ['I\u2019m a pilot. I know exactly how long this takes.', 'I\u2019ve landed in worse. It isn\u2019t up to me any more. The plane decides.', 'I still put my hands on the controls. So the passengers can see them.'],
  'It\u2019ll clear by five. Don\u2019t tell them I said so.',
  { skin: 0, hair: 'side', hairC: '#8f8f8d', age: .7, w: 1.02, h: 1.05, top: '#20283c', style: 'blazer', shirt: '#eef0f0', tie: '#20283c', legs: '#20283c', moustache: 1, nose: 1.15, pose: 'bench', prop: 'case', epaulettes: 1 });
add('Bea', 0, 6, .7, 'f', 'Young person!',
  ['I\u2019ve asked three screens and a floor cleaner.', 'I\u2019m going to a wedding. It\u2019s mine.', 'I\u2019m eighty-one. He\u2019s waited since October. He can wait till breakfast.'],
  'A blanket. Well, that\u2019s our first wedding present.',
  { skin: 0, hair: 'curls', hairC: '#efece6', age: 1, w: 1.0, h: .88, female: 1, top: '#9b4f86', style: 'coat', shirt: '#f3dfe3', legs: '#c9b9a8', glasses: 'big', nose: 1.1, skirt: 1, pose: 'sitcase', prop: 'hatbox' });

// ---- 20:00
add('Lucia', 1, 8, .8, '', 'Can somebody please decide something?',
  ['I\u2019ve a meeting at nine where nobody will decide anything.', 'We\u2019ve an assistant that writes up the meetings. It\u2019s very kind about us.', 'It wrote that I agreed. I never said a word.'],
  'Write down that I disagreed. Just there. Thank you.',
  { skin: 2, hair: 'wavy', hairC: '#3b241b', age: .45, w: 1.0, female: 1, top: '#e6dccb', style: 'coat', shirt: '#2f3d4d', legs: '#2f3d4d', nose: 1.2, brow: .4, pose: 'stand', prop: 'laptop' });
add('Sefa', 1, 12, 0, '', '',
  ['I\u2019m all good. Bit big for the chair, that\u2019s all.', 'I\u2019m off to see my brother. He\u2019s not been well.', 'They said come now. That was this morning.'],
  'If there\u2019s ever one seat. If there\u2019s only one, I mean.',
  { skin: 4, hair: 'topknot', hairC: '#16110f', age: .3, w: 1.42, h: 1.08, beard: 'short', top: '#4a5e50', style: 'puffer', legs: '#2f3236', nose: 1.25, pose: 'bench', slump: .4 });
add('Colette', 1, 9, .8, 'g', 'I have a connection to make!',
  ['I\u2019m a lawyer. I bill by the six minutes. This is costing somebody a fortune.', 'They\u2019ve sent a copy of me to the hearing.', 'It\u2019s doing well. I keep looking to see if it\u2019s losing.'],
  'Fine. I\u2019ll put the phone face down. Look. Face down.',
  { skin: 6, hair: 'crop', hairC: '#14100f', age: .4, w: .92, h: 1.05, female: 1, top: '#d9dbe0', style: 'coat', shirt: '#1f2126', legs: '#1f2126', earrings: 1, nose: 1.05, pose: 'stand', prop: 'phone' });
add('Jun', 1, 7, .4, '', 'Can I leave this with someone?',
  ['I\u2019m a courier. It\u2019s a kidney. No, I\u2019m joking, it\u2019s a hard drive.', 'It\u2019s somebody\u2019s whole company. They didn\u2019t trust the internet with it.', 'Between us, I\u2019d rather it was the kidney. I\u2019d know what it was for.'],
  'I\u2019ll sleep on it. On top of it, I mean.',
  { skin: 1, hair: 'undercut', hairC: '#16110f', age: .15, w: .95, top: '#3b8f86', style: 'puffer', legs: '#30343c', nose: .85, eyes: .8, pose: 'sitcase', prop: 'steelcase' });
add('Noor', 1, 11, 0, '', '',
  ['I\u2019m not stuck, I\u2019m working. This is the only quiet I get.', 'Eleven agents report to me. Every one of them says it\u2019s going well.', 'One of them\u2019s wrong and I can\u2019t find which.'],
  'Ask them all the same thing twice. Yes. Of course.',
  { skin: 3, hair: 'hijab', hairC: '#6a5a8c', age: .3, w: .95, female: 1, top: '#8f86a8', style: 'coat', legs: '#3b3850', nose: 1.05, pose: 'floor', prop: 'laptop', tired: 1 });
add('Pat', 1, 9, 0, '', '',
  ['I work here, love. I only sat down for a minute.', 'The machine does the floors. I do where the machine\u2019s been.', 'Last bus went at six. I didn\u2019t like to say. I\u2019m not a passenger.'],
  'There\u2019s blankets for staff? Since when?',
  { skin: 0, hair: 'short', hairC: '#a8562f', age: .6, w: 1.08, h: .95, female: 1, top: '#5f86a6', style: 'tabard', shirt: '#e8e4de', legs: '#3d4450', nose: 1.05, pose: 'bench', tired: 1, prop: 'bucket' });
add('Viktor', 1, 7, 1, '', 'This is a disgrace!',
  ['This is a disgrace, and I\u2019m writing all of it down.', 'I review hotels. Eleven thousand reviews. Airports as well, now.', 'Nobody\u2019s ever written back.'],
  'Could you say that again? I\u2019d like to get it right.',
  { skin: 0, hair: 'bald', hairC: '#7a6652', age: .55, w: 1.05, beard: 'goatee', top: '#7c6a3e', style: 'coat', shirt: '#c7bfae', legs: '#3c3730', glasses: 'thin', nose: 1.3, brow: .8, flush: .6, pose: 'stand', prop: 'case' });
add('Amara', 1, 7, .7, 'fs', 'Has anyone got a plug?',
  ['It\u2019s for the bottle warmer. She won\u2019t take it cold.', 'I go back to work on Monday. She\u2019s eleven weeks.', 'They kept going without me. Nobody rang once. I checked.'],
  'The staff room? Oh, thank God. A door.',
  { skin: 6, hair: 'puffs', hairC: '#17110f', age: .2, w: 1.0, female: 1, top: '#d98a5b', style: 'cardigan', shirt: '#f1e6d6', legs: '#4e5a48', nose: 1, pose: 'stand', prop: 'baby', tired: 1 });
add('Eli', 1, 10, 0, '', '',
  ['I\u2019ve ninety essays to mark. I\u2019m pretending to.', 'Eighty-nine of them wrote the same one. It\u2019s a good essay.', 'One boy wrote a bad one himself. How do I tell him it\u2019s the best?'],
  'Just like that? All right. I\u2019ll write it in pen.',
  { skin: 1, hair: 'curly', hairC: '#4a3324', age: .35, w: .95, h: 1.03, beard: 'short', top: '#a4663d', style: 'jumper', shirt: '#dfe3da', legs: '#4b5448', glasses: 'round', nose: 1.15, pose: 'floor', prop: 'papers' });

// ---- 22:00
add('Petra', 2, 8, .8, '', 'I said it would snow!',
  ['I\u2019m a forecaster. I said this on Thursday.', 'They\u2019ve got a model now. It\u2019s right more often than I am.', 'It said sunny.'],
  'I\u2019m not enjoying this. I\u2019m enjoying it slightly.',
  { skin: 0, hair: 'pony', hairC: '#c9a36a', age: .4, w: .98, h: 1.04, female: 1, top: '#c23f4e', style: 'puffer', legs: '#46505f', nose: 1.1, flush: .6, pose: 'stand', prop: 'rucksack', hat: 0 });
add('Samir', 2, 10, 0, '', '',
  ['I\u2019m not flying. I drive the taxi. I drove the taxi.', 'It drives itself now. It\u2019s under a metre of snow, being very calm.', 'They pay me to sit in the front. People like somebody in the front.'],
  'You\u2019d sit in the front? Most people get in the back.',
  { skin: 3, hair: 'thin', hairC: '#55504c', age: .7, w: 1.1, moustache: 1, top: '#6b7f52', style: 'jumper', shirt: '#e4dccb', legs: '#47413b', nose: 1.3, pose: 'bench', slump: .3 });
add('Ffion', 2, 8, .85, 'g', 'I\u2019m speaking at nine!',
  ['I\u2019m giving a talk at nine. On staying calm.', 'It\u2019s the same talk. I\u2019ve given it a hundred and twelve times.', 'I can\u2019t remember what comes after the first slide.'],
  '\u201cGood morning.\u201d That\u2019s what comes after.',
  { skin: 0, hair: 'bob', hairC: '#b8432b', age: .45, w: .95, female: 1, top: '#2a7f8f', style: 'blazer', shirt: '#f4ecdf', legs: '#24303c', earrings: 1, nose: 1, flush: .7, pose: 'stand', prop: 'case' });
add('Otto', 2, 12, 0, 'f', '',
  ['I mended clocks for fifty years. Yours is four minutes slow.', 'My wife used to say I was never once on time.', 'I\u2019m bringing her home.'],
  'She\u2019s in the small case. Thank you. Gently.',
  { skin: 0, hair: 'wild', hairC: '#f0eeea', age: 1, w: .9, h: .92, top: '#4b4a52', style: 'coat', shirt: '#d8d2c4', tie: '#5d2f3a', legs: '#4b4a52', glasses: 'round', nose: 1.3, pose: 'bench', slump: .7, prop: 'smallcase' });
add('Kezia', 2, 6, .75, 's', 'My phone\u2019s on one percent!',
  ['One percent. If it dies, my mum will ring the actual police.', 'She watches me on the map. I\u2019ve been a dot since I was nine.', 'I said I was at my friend\u2019s. The dot says airport.'],
  'You\u2019ll talk to her? You don\u2019t know my mum.',
  { skin: 4, hair: 'long', hairC: '#251a2b', age: 0, w: .84, h: .94, female: 1, top: '#8f6fc0', style: 'hoodie', legs: '#8fa0b4', nose: .85, pose: 'floor', prop: 'phone' });
add('Bruno', 2, 9, .9, '', 'Are any of you real?',
  ['Which one are you? Never mind. You\u2019ve all got the same face.', 'I ran a call centre. There\u2019s a cupboard now that does it.', 'The cupboard has my voice. They asked so nicely.'],
  'Say something only you would say. Ha. That\u2019ll do.',
  { skin: 2, hair: 'slick', hairC: '#2a211d', age: .5, w: 1.18, beard: 'stubble', top: '#8c4a35', style: 'coat', shirt: '#dfd8cd', legs: '#363339', nose: 1.35, brow: .5, pose: 'stand' });
add('Lin', 2, 11, 0, 'g', '',
  ['Don\u2019t fuss. I\u2019m only cold.', 'I\u2019m a surgeon. Seven o\u2019clock, somebody\u2019s daughter. The robot\u2019s there already.', 'It could start without me. I keep thinking, what if it goes fine?'],
  'Then I\u2019d sleep, I suppose. Then I\u2019d sleep.',
  { skin: 1, hair: 'lowbun', hairC: '#2a2523', age: .55, w: .86, h: .97, female: 1, top: '#a9b8b2', style: 'coat', shirt: '#33413d', legs: '#33413d', nose: .85, eyes: .75, pose: 'bench', tired: 1 });
add('Dov', 2, 7, .7, '', 'Is this thing on?',
  ['I do comedy at company parties. You\u2019ve laughed at me. You don\u2019t remember.', 'A bank asked for jokes about the layoffs. Tasteful ones.', 'The best one was true, and a man at table six went home.'],
  'You laughed in the right place. Nobody does.',
  { skin: 1, hair: 'curly', hairC: '#6e6a66', age: .55, w: 1.02, h: .96, top: '#b8872f', style: 'blazer', shirt: '#26262b', legs: '#3a3440', nose: 1.45, pose: 'sitcase', prop: 'case' });
add('Ruth', 2, 10, 0, '', '',
  ['Who\u2019s milking? That\u2019s all I\u2019m thinking. Who\u2019s milking.', 'The robot milks. It sends me a picture of each cow.', 'There\u2019s one won\u2019t go in for it. She waits for me.'],
  'You\u2019ll look at the pictures? That\u2019s her. With the ear.',
  { skin: 0, hair: 'short', hairC: '#b9a98f', age: .65, w: 1.1, female: 1, top: '#51624a', style: 'gilet', shirt: '#a84c3c', legs: '#5a4c3e', nose: 1.15, flush: .9, pose: 'bench', boots: 1 });

// ---- 01:00
add('Nils', 3, 9, .85, 'g', 'I\u2019ve been up since yesterday!',
  ['I manage four people. And two hundred that aren\u2019t people.', 'I gave the four of them the same review. I was tired. It wrote it.', 'They all said thank you. That\u2019s the bit.'],
  'Four names. I can do four names. Have you got a pen?',
  { skin: 0, hair: 'side', hairC: '#d9bd84', age: .3, w: .95, h: 1.1, beard: 'short', top: '#5b7da0', style: 'gilet', shirt: '#f0efe9', legs: '#3b3a45', nose: 1.1, tired: 1, pose: 'stand', prop: 'laptop' });
add('Mei', 3, 11, 0, 'f', '',
  ['She shows you a photograph of a blue door.', 'She shows you the street the door is on.', 'She shows you who used to open it.'],
  'She holds your hand for a while. Then she sleeps.',
  { skin: 1, hair: 'lowbun', hairC: '#c9c6c2', age: 1, w: .85, h: .86, female: 1, top: '#a8433f', style: 'quilt', legs: '#3b3b44', nose: .75, eyes: .65, pose: 'bench', prop: 'bag', narrates: 1 });
add('Joss', 3, 8, .7, '', 'Is there a heater?',
  ['I pick orders in a warehouse. The headset tells me where to walk.', 'I\u2019m that used to it, I went where it said on my day off.', 'It\u2019s switched off tonight. I came in and didn\u2019t know which way to go.'],
  'Left. Ha. All right. Left.',
  { skin: 0, hair: 'beanie', hairC: '#6b4a33', hatC: '#c8553d', age: .2, w: 1.0, beard: 'stubble', top: '#56606b', style: 'hoodie', legs: '#2c2f36', nose: 1, pose: 'stand' });
add('Caro', 3, 11, 0, '', '',
  ['I\u2019m between jobs. I\u2019m between cities. I\u2019m between flights.', 'Everyone was lovely. They gave me a candle.', 'I trained the thing that has my job. It still says \u201cno rush\u201d like I do.'],
  'I\u2019ll light it. Is that allowed? I\u2019ll hold it, then.',
  { skin: 2, hair: 'pony', hairC: '#6b3f26', age: .3, w: .92, female: 1, top: '#d7b45c', style: 'jumper', legs: '#495a75', scarf: '#7a4a56', nose: 1, pose: 'floor', prop: 'box' });
add('Idris', 3, 7, .8, '', 'That\u2019s me! That\u2019s my voice!',
  ['The voice on the speakers? \u201cWe apologise for the delay\u201d? That\u2019s me.', 'I said it once, in a cupboard, years ago. They paid me for an hour.', 'I\u2019ve been sorry in forty airports ever since.'],
  'You\u2019re sorry? No, no. That\u2019s my line.',
  { skin: 6, hair: 'short', hairC: '#8e8983', age: .65, w: 1.1, h: 1.03, beard: 'full', top: '#3f3b55', style: 'coat', shirt: '#cbb8a0', scarf: '#d08a3e', legs: '#2f2d38', nose: 1.2, pose: 'stand' });
add('Greta', 3, 8, .9, 'g', 'Do you know who I work for?',
  ['I work for someone important. I can\u2019t say who.', 'I write what she says. Then I write what people say about it.', 'Tonight she asked what I thought. I had to look it up.'],
  'What do I think? I think it\u2019s cold. I think it\u2019s very cold.',
  { skin: 0, hair: 'fringe', hairC: '#dcc79a', age: .25, w: .88, h: 1.02, female: 1, top: '#7a2f3f', style: 'coat', shirt: '#eee6dc', legs: '#25232b', nose: .95, brow: .5, pose: 'stand', prop: 'phone' });
add('Tobi', 3, 10, 0, '', '',
  ['I fix the lifts. You only meet me when it\u2019s gone wrong.', 'Nothing\u2019s gone wrong. I\u2019m just stood here.', 'It\u2019s my birthday. Since midnight.'],
  'Don\u2019t sing. All right. Quietly.',
  { skin: 6, hair: 'fade', hairC: '#15100e', age: .2, w: 1.08, h: 1.06, top: '#33527a', style: 'jumper', legs: '#33527a', nose: 1.1, pose: 'stand', prop: 'toolbox' });
add('Salome', 3, 6, .7, 'fs', 'I need to lie down!',
  ['I\u2019m fine. We\u2019re both fine. I\u2019d just like some floor.', 'I haven\u2019t told work. There\u2019s a big launch in June. So is this.', 'My boss is in here somewhere. Don\u2019t look round.'],
  'Put the blanket higher. Higher. Perfect.',
  { skin: 4, hair: 'wavy', hairC: '#2b1a17', age: .3, w: 1.0, female: 1, belly: 1, top: '#c57f86', style: 'jumper', legs: '#55485b', nose: 1.05, pose: 'stand', prop: 'case' });

// ---- 04:00
add('Henk', 4, 10, 0, '', '',
  ['I\u2019ve been ploughing that road since noon. It keeps coming back.', 'They said stop, the machine\u2019s got it. Then the machine got stuck.', 'I dug it out. It said thank you. I nearly cried.'],
  'Ten minutes. Then I\u2019m going out again.',
  { skin: 0, hair: 'beanie', hairC: '#8d7a62', hatC: '#3f5a72', age: .6, w: 1.25, h: 1.04, beard: 'full', top: '#e07a3a', style: 'puffer', legs: '#3a4048', nose: 1.3, flush: 1, pose: 'stand', boots: 1 });
add('Rosalind', 4, 9, .9, 'g', 'I own part of this airport!',
  ['I own nine percent of this building. Which bit is the warm bit?', 'I\u2019ve sat on the board for years. I\u2019ve never sat in here.', 'The copies were my idea. It looked very good on the slide.'],
  'How many of you are there now? And are you all right?',
  { skin: 1, hair: 'crop', hairC: '#e6e4e1', age: .75, w: .9, h: 1.0, female: 1, top: '#f0ebe2', style: 'coat', shirt: '#33323a', legs: '#33323a', earrings: 1, nose: 1.15, pose: 'stand', prop: 'bag' });
add('Anton', 4, 12, 0, '', '',
  ['I\u2019m meeting someone. Her flight isn\u2019t on the board.', 'We\u2019ve written to each other every day for two years.', 'I asked if she was a person. She said, does it matter? I came anyway.'],
  'I\u2019ll give it till breakfast. Then you can tell me.',
  { skin: 2, hair: 'curly', hairC: '#2a1e19', age: .35, w: .98, top: '#3d6b63', style: 'coat', shirt: '#efe5d2', legs: '#3b3630', nose: 1.2, pose: 'stand', prop: 'flowers' });
add('Yusuf', 4, 10, 0, 'f', '',
  ['Don\u2019t get up. Well, you\u2019re up. Sit, then.', 'I\u2019m ninety. I have been put on the wrong plane in four countries.', 'Every time, somebody sat down with me. I keep a list of the names.'],
  'That\u2019s a good name. That\u2019s going on the list.',
  { skin: 4, hair: 'bald', hairC: '#efece8', age: 1, w: .95, h: .94, beard: 'long', top: '#b9a37d', style: 'coat', shirt: '#efe9dd', legs: '#7a6d58', kufi: '#f2ede2', nose: 1.3, pose: 'bench', prop: 'cane' });
add('Cass', 4, 7, .8, '', 'Is one of you spare?',
  ['There\u2019s more of you than there are of us. Has anyone noticed that?', 'I find staff for hospitals. I\u2019d give anything for fifty of one person.', 'Then I try to think who. And I can\u2019t think who.'],
  'Not me. God. Imagine the kitchen.',
  { skin: 5, hair: 'topknot', hairC: '#3a2018', age: .4, w: 1.1, female: 1, top: '#4f8a5b', style: 'puffer', legs: '#3b3f4a', nose: 1.05, pose: 'stand', prop: 'rucksack' });
add('Theo', 4, 8, 0, 'fs', '',
  ['I\u2019m not lost. I\u2019m waiting where I was told.', 'Mum\u2019s on a call. She said two minutes.', 'That was when the pizza place was open.'],
  'There she is. She\u2019s still on it.',
  { skin: 0, hair: 'mop', hairC: '#a8713e', age: 0, child: 1, w: 1.0, h: .66, top: '#3f86b5', style: 'puffer', legs: '#5b4a3c', nose: .6, flush: .8, pose: 'sitcase', prop: 'dino' });

root.PEOPLE = P;
if (typeof module !== 'undefined') module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
