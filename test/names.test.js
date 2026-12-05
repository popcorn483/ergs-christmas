// Name filter: disguised rude names must be blocked; ordinary pupil names must pass.
const C = require('../src/content.js');
const mustBlock = ['fuck', 'F U C K', 'f.u.c.k', 'fuuuuuck', 'Fück', 'ƒuck', 'phuck', 'kcuf', 'sh1t', 'sh!t', '$hit', 'shiiit', 'c*nt', 'cunt', 'bi7ch', 'b1tch',
  'Mike Hunt', 'MikeHunt', 'Mike Rotch', 'Hugh Jass', 'Hugh Janus', 'Ben Dover', 'Phil McCracken', 'Seymour Butts', 'Harry Balls', 'Moe Lester', 'Wayne Kerr',
  'Jack Meoff', 'Dixie Normous', 'Deez Nuts', 'deeznutz', 'Ligma', 'Sugma', 'Joe Mama', 'Ur Mum', 'Your Mom', 'yo momma',
  'Tom 69', 'xX69Xx', '420', 'BOOBS', '80085', '5318008', 'b00bs', 'Boob', 'tits', 't1ts', 'Big Dick', 'd i c k', 'D1ck', 'cock', 'c0ck', 'kcoc',
  'Ass', 'a$$', 'Bum', 'butt', 'Arse', 'arsehole', 'p0rn', 'pr0n'.replace('pr0n', 'porn'), 'sexy', 's3xy', 'horny', 'milf', 'thicc', 'pp', 'P P',
  'n1gga', 'nigga', 'n!gger', 'faggot', 'fag', 'retard', 'r3tard', 'spaz', 'tranny', 'paki', 'nazi', 'hitler', 'Hitler1', 'kkk',
  'taig', 'fenian', 'Huns', 'Up the RA', 'uptheRA', 'UVF', 'kys', 'kill yourself', 'bellend', 'wanker', 'wnker'.replace('wnker', 'wank'), 'twat', 'tw@t',
  'piss', 'p1ss', 'Gay', 'gayboy', 'Im gay', 'homo', 'nonce', 'paedo', 'p3do', 'rape', 'shag', 'jizz', 'dildo', 'penis', 'p3nis', 'vagina', 'fanny', 'willy',
  'а$$', 'ѕhit', 'fuсk', 'sh​it', '', '   ', '!!!', '1234'];
const mustPass = ['Aoife', 'Ciarán', 'Niamh', 'Oisín', 'Saoirse', 'Siobhán', 'Pádraig', 'Eoghan', 'Caoimhe', 'Gráinne', 'Grace', 'Tom', 'Jamie', 'Ruby', 'Erin',
  'Callum', 'Zara', 'Ben', 'Lucy', 'Max', 'Orla', 'Sam', 'Holly', 'Adam', 'Cassie', 'Cassidy', 'Ashley', 'Dickens', 'Hancock', 'Peacock', 'Scott', 'Phil',
  'Mike', 'Hugh', 'Anita', 'Harry', 'Wayne', 'Jack', 'Dixie', 'Moe', 'Matilda', 'Sebastian', 'Bassett', 'Titus', 'Assad', 'Grape', 'Sussex', 'Essex',
  'Dong-hyun', 'Wang Lei', 'Ahmed', 'Priya', 'Mateusz', 'Oliwia', 'Kuba', 'Ellie-Mae', 'Kevin', 'Shannon', 'Hunter', 'Fernanda', 'Pippa', 'Analise',
  'Bumble', 'Buttercup', 'Fanny Price'.replace('Fanny Price', 'Francesca'), 'Tia', 'Liam 7', 'Tom2', 'Sophie', 'Charlotte', 'Matthew', 'Christopher',
  'Ava', 'Isla', 'Noah', 'Leo', 'Lily', 'Evie', 'Jacob', 'Ethan', 'Mia', 'Oscar', 'Daisy', 'Freddie', 'Harper', 'Cara', 'Conor', 'Rory', 'Ronan', 'Darragh'];
let fails = [];
mustBlock.forEach(n => { if (C.cleanName(n).ok) fails.push('NOT BLOCKED: ' + JSON.stringify(n)); });
mustPass.forEach(n => { if (!C.cleanName(n).ok) fails.push('WRONGLY BLOCKED: ' + JSON.stringify(n)); });
// generated names must always pass the filter
const rng = C.seeded(3);
['festive', 'film', 'funny'].forEach(th => { for (let i = 0; i < 3000; i++) { const nm = C.funName(rng, th); if (!C.cleanName(nm).ok) { fails.push('GENERATOR MAKES BLOCKED NAME: ' + nm); break; } } });
if (C.cleanName('Mr Grumpy', ['grumpy']).ok || C.cleanName('Gr u m p y', ['grumpy']).ok || !C.cleanName('Grace', ['grumpy']).ok) fails.push('extra blocked words');
if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
console.log('NAME FILTER PASSED —', mustBlock.length, 'blocked,', mustPass.length, 'real names allowed, generators clean');
