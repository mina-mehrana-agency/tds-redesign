// All wording below is the client's current copy from tds.mehrana.agency.
export const PHONE = '604-551-8179', TEL = 'tel:+16045518179', SMS = 'sms:+16045518179';
export const GMB = 'https://www.google.com/maps?cid=11220807475105061165';
export const REVIEWS = [
  ['Sofia B.', 'Great fast service, reasonable price. I needed an urgent replacement of car keys, mailbox and locker. Kam was available to come to my house very fast and got it all done in top quality. He was very nice and easy to communicate.'],
  ['Aynaz S.', 'I had a great experience with Kami! He was professional, friendly, and very helpful. The service was excellent, and everything was handled quickly and efficiently. He made the whole process smooth and stress-free. Highly recommend Kami and Trusted Door Solution Locksmith to anyone looking for reliable and professional service!'],
  ['Nayer H.', 'Excellent service! Very professional, friendly, and punctual. He was also incredibly accommodating and adjusted his schedule multiple times to fit mine. I really appreciate his flexibility and excellent customer service. Highly recommended!'],
  ['Amir Hossein B.', 'Lost my car key and house key and had this company come and save the day. They changed and upgrade my locks and make me new car key. I will definitely call them when ever I need help.'],
] as const;
export const STEPS = [
  ['Call or text', 'Say your address and what is wrong. A photo of the lock helps, and for a car, the make, model and year.'],
  ['You hear the price', 'Kam tells you what the job is and what it costs before he starts. You decide.'],
  ['Kam comes to you', 'Tools and parts come in the van. The lock is tested with you before he leaves.'],
] as const;
export const GROUPS = [['home', 'Home'], ['business', 'Business'], ['car', 'Car'], ['doors', 'Doors']] as const;
export const SERVICES = [
  { g: 'home', t: 'House lockout', d: 'Locked out of a house, condo or townhouse? Call with your location for urgent help.', h: '/house-lockout', p: 'd23eaa9d9cb844d390fa8bebda585037', a: 'Black lever handle and deadbolt on a white entry door' },
  { g: 'home', t: 'Rekeying & lock changes', d: 'Moving in or changing who has access? We compare rekeying with replacing your locks.', h: '/rekey-locks', p: 'fdcf5dfe75314e0fb42d73a4a9e20e1e', a: 'New black locks on brown double doors in Burnaby' },
  { g: 'home', t: 'Lock repair & installation', d: 'Sticking keys, loose hardware or a deadbolt that binds. We check the lock and the door together.', h: '/lock-repair', p: 'fb281584841647c9ab6ebb64ff37bf17', a: 'Matte black deadbolt and lever set on a residential door' },
  { g: 'home', t: 'Smart locks', d: 'Keypad and smart deadbolts fitted to your door, set up and tested before we leave.', h: '/smart-lock-installation', p: '2b45d7e0ae4146958153553aa1a7ba2b', a: 'Keypad smart deadbolt on a grey front door' },
  { g: 'business', t: 'Commercial locksmith', d: 'Business locks, rekeying, master key systems and exit hardware for shops, offices and strata.', h: '/commercial-locksmith', p: 'da3cec9e333b42029e5bc4a3acebad14', a: 'Commercial exit hardware from a Burnaby restaurant job' },
  { g: 'business', t: 'Panic bar repair', d: 'Push bars that stick, will not latch or fail inspection, repaired or replaced.', h: '/panic-bar-repair', p: '50837319e07d4622a2a3026e8e1ff8fc', a: 'Push-bar exit hardware on a commercial glass door' },
  { g: 'business', t: 'Storefront doors', d: 'Storefront locks, pivots and continuous hinges for glass and aluminum doors.', h: '/storefront-door-repair', p: 'ca22d44104d548e1a28b32c6f77a3d46', a: 'Glass and wood storefront double doors' },
  { g: 'car', t: 'Car keys & fobs', d: 'Replacement keys, spare keys and fob programming. Send the make, model and year.', h: '/car-keys', p: '2e3f43760cfb4601a635d227b2882a5c', a: 'Programmed smart key fob handed over beside the car' },
  { g: 'doors', t: 'Door closer repair', d: 'Doors that slam or will not shut on their own, adjusted or fitted with a new closer.', h: '/door-closer-repair', p: '7f4eec1b11f246e19f1b835dc4f4951e', a: 'Commercial steel double doors with closers' },
  { g: 'doors', t: 'Home door & frame repair', d: 'Doors that drag, latches that miss the strike, split frames after a break-in.', h: '/residential-door-repair', p: 'fc988b58d17546c791fe7b9da05fdfbf', a: 'Door frame in Coquitlam after the repair' },
];
export const WORK = [
  { g: 'business', t: 'Restaurant exit hardware', c: 'Burnaby', p: 'da3cec9e333b42029e5bc4a3acebad14', a: 'Commercial push-bar exit hardware on a Burnaby restaurant door' },
  { g: 'home', t: 'Entrance keypad and handles', c: 'Coquitlam', p: '07a6e5dd99e744dd978cbadf95aa1932', a: 'Keypad deadbolt and black handles on a white double entrance in Coquitlam' },
  { g: 'car', t: 'Spare keys for a Ford Edge', c: '', p: '14293a877ae84062bf0af0bb0f56b1f2', a: 'Four new remote keys cut for a Ford Edge' },
  { g: 'business', t: 'Keypad lock for a back door', c: '', p: '99169851d1304b12893f7f86a5e405b0', a: 'Mechanical keypad lock on a commercial steel door' },
  { g: 'doors', t: 'Door frame repair', c: 'Coquitlam', p: 'fc988b58d17546c791fe7b9da05fdfbf', a: 'Door frame in Coquitlam after the repair' },
  { g: 'car', t: 'Infiniti smart key', c: '', p: '7da33feee6b8461db0f13faa4c93328d', a: 'Smart key programmed for an Infiniti SUV' },
  { g: 'business', t: 'Keypad lock on a storefront door', c: '', p: 'ce222f606d9f4189a1e2ef13398528ba', a: 'Mechanical keypad lock on an aluminum storefront door' },
  { g: 'home', t: 'Black lever on an interior door', c: '', p: '529112be968c4214ae8fb45f19f7e3e4', a: 'Matte black lever handle on a grey interior door' },
  { g: 'business', t: 'Storefront entrance', c: '', p: 'd69a09f203bb42bda65ea941f2782e24', a: 'Storefront glass entrance door after a lock job' },
];
export const AREAS = [
  ['Coquitlam', '/locksmith-coquitlam', 'Home base'], ['Burquitlam', '/locksmith-burquitlam', 'Home base'], ['Burnaby', '/locksmith-burnaby', 'Regular'],
  ['Port Moody', '/locksmith-port-moody', 'Regular'], ['Port Coquitlam', '/locksmith-port-coquitlam', 'Call to check'], ['Vancouver', '/locksmith-vancouver', 'Call to check'], ['North Vancouver', '/locksmith-north-vancouver', 'Call to check'],
] as const;
export const FAQ = [
  ['Should I rekey or replace my locks?', 'Rekeying changes which keys operate compatible existing locks. Worn, damaged or unsuitable hardware may need replacement. We assess the condition before recommending work.'],
  ['Can you repair a door that will not latch?', 'Yes. Describe whether the door drags, the latch misses the strike or the closer fails to shut it. The repair may involve alignment, hinges, frame or lock hardware.'],
  ['Do you provide free estimates?', 'Call or text your location, a description and a photo for an estimate. We explain the proposed repair, labour, parts and applicable charges before work begins.'],
  ['What should I send for car keys?', 'The vehicle make, model and year, and whether you still have a working key. That tells us if it is a spare, a replacement or a fob to program.'],
] as const;
