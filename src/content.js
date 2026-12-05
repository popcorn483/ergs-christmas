/* ===== CONTENT: questions, puzzles and challenge generators =====
   Everything here is evergreen (no dated facts) so the game stays timeless.
   Level: 1 = suits all ages (Y8 up), 2 = harder (Y11 up). */
(function (root) {
  'use strict';

  // [question, correct, wrong, wrong, wrong, level]  (2 wrongs only = 3 options; "True"/"False" = true/false)
  const QUIZ = {
    xmas: [
      ['In the carol, how many gifts are given in total over the Twelve Days of Christmas?', '364', '78', '144', '12', 2],
      ['Which country sends a Christmas tree to London\'s Trafalgar Square every year?', 'Norway', 'Sweden', 'Finland', 'Denmark', 1],
      ['What is Scrooge\'s first name in Dickens\' "A Christmas Carol"?', 'Ebenezer', 'Ezekiel', 'Edmund', 'Eustace', 1],
      ['In "A Christmas Carol", what is the name of Scrooge\'s dead business partner?', 'Jacob Marley', 'Bob Cratchit', 'Fred Fezziwig', 'Tiny Tim', 1],
      ['Which family does Tiny Tim belong to?', 'The Cratchits', 'The Marleys', 'The Fezziwigs', 'The Scrooges', 1],
      ['Which red-leaved plant, native to Mexico, is a Christmas favourite?', 'Poinsettia', 'Holly', 'Amaryllis', 'Christmas cactus', 1],
      ['Who popularised the Christmas tree in Britain in Victorian times?', 'Prince Albert', 'Charles Dickens', 'King Henry VIII', 'Winston Churchill', 1],
      ['Who invented the Christmas cracker?', 'Tom Smith, a London sweet-maker', 'Thomas Edison', 'Queen Victoria', 'Charles Dickens', 2],
      ['What is 26 December called in Ireland?', 'St Stephen\'s Day', 'St Patrick\'s Day', 'Little Christmas', 'Twelfth Night', 1],
      ['Which saint is Santa Claus based on?', 'Saint Nicholas', 'Saint Patrick', 'Saint Christopher', 'Saint George', 1],
      ['Saint Nicholas was bishop of Myra. Which modern country is Myra in?', 'Turkey', 'Greece', 'Italy', 'Finland', 2],
      ['How many nights does Hanukkah last?', '8', '7', '10', '12', 1],
      ['What is the French name for the chocolate Yule log cake?', 'Bûche de Noël', 'Pain de Noël', 'Gâteau des Rois', 'Croquembouche', 2],
      ['What season is it in Australia at Christmas?', 'Summer', 'Winter', 'Autumn', 'Spring', 1],
      ['Many Orthodox churches celebrate Christmas on which date?', '7 January', '6 December', '1 January', '25 January', 2],
      ['What date is the Epiphany, or "Little Christmas"?', '6 January', '1 January', '2 February', '31 December', 1],
      ['How many sides does a snow crystal usually have?', '6', '5', '8', '4', 1],
      ['What were the three gifts brought by the Wise Men?', 'Gold, frankincense and myrrh', 'Gold, silver and bronze', 'Bread, wine and oil', 'Silk, spices and salt', 1],
      ['Victorian postmen were nicknamed after which bird because of their red uniforms?', 'Robins', 'Cardinals', 'Wrens', 'Finches', 2],
      ['In which language was "Silent Night" first written?', 'German', 'English', 'Latin', 'French', 1],
      ['Which composer wrote the music for the ballet "The Nutcracker"?', 'Tchaikovsky', 'Mozart', 'Beethoven', 'Vivaldi', 2],
      ['Stollen is a Christmas bread from which country?', 'Germany', 'Italy', 'Spain', 'Poland', 1],
      ['Panettone is a Christmas cake from which country?', 'Italy', 'France', 'Austria', 'Portugal', 1],
      ['Christmas Island in the Indian Ocean belongs to which country?', 'Australia', 'United Kingdom', 'India', 'New Zealand', 2],
      ['What colour are mistletoe berries?', 'White', 'Red', 'Black', 'Purple', 1],
      ['Brussels sprouts belong to which plant family?', 'Cabbage', 'Potato', 'Onion', 'Pea', 1],
      ['The word "Noël" comes from a Latin word meaning…', 'Birth', 'Snow', 'Light', 'Gift', 2],
      ['In "Xmas", the X stands for the first letter of "Christ" in which language?', 'Greek', 'Latin', 'Hebrew', 'Irish', 2],
      ['"Nollaig Shona" means Happy Christmas in which language?', 'Irish', 'Welsh', 'Scottish Gaelic', 'Icelandic', 1],
      ['"Feliz Navidad" means Happy Christmas in which language?', 'Spanish', 'Italian', 'Portuguese', 'French', 1],
      ['"Frohe Weihnachten" means Happy Christmas in which language?', 'German', 'Dutch', 'Swedish', 'Polish', 1],
      ['"God Jul" means Happy Christmas in which language?', 'Swedish', 'German', 'Finnish', 'Russian', 1],
      ['How many reindeer pull the sleigh in the poem "A Visit from St Nicholas"?', '8', '6', '9', '12', 1],
      ['Which of these is NOT one of the reindeer in the poem "A Visit from St Nicholas"?', 'Rudolph', 'Comet', 'Vixen', 'Cupid', 1],
      ['Turkeys are originally native to which continent?', 'North America', 'Europe', 'Africa', 'Asia', 1],
      ['What is the shortest day of the year in Northern Ireland called?', 'The winter solstice', 'The equinox', 'The eclipse', 'The aphelion', 1],
      ['Which ancient tomb in County Meath lights up at sunrise on the winter solstice?', 'Newgrange', 'Stonehenge', 'Navan Fort', 'Tara', 2],
      ['In the carol, Good King Wenceslas was duke of which land?', 'Bohemia', 'Bavaria', 'Burgundy', 'Brittany', 2],
      ['How many Yule Lads visit children in Icelandic tradition?', '13', '3', '7', '24', 2],
      ['Which fast-food meal is a hugely popular Christmas dinner in Japan?', 'Fried chicken', 'Pizza', 'Burgers', 'Sushi', 1],
      ['What coin was traditionally hidden in a Christmas pudding for luck?', 'A sixpence', 'A penny', 'A pound', 'A shilling', 2],
      ['"Stir-up Sunday" is traditionally the day to make what?', 'Christmas pudding', 'Mince pies', 'Gingerbread', 'Mulled wine', 2],
      ['How many candles are traditionally on an Advent wreath (not counting a centre candle)?', '4', '3', '5', '7', 1],
      ['What do North Americans usually call wild reindeer?', 'Caribou', 'Moose', 'Elk', 'Bison', 1],
      ['Both male and female reindeer grow antlers.', 'True', 'False', null, null, 1],
      ['Wild polar bears and penguins live together at the North Pole.', 'False', 'True', null, null, 1],
      ['Holly berries are safe for people to eat.', 'False', 'True', null, null, 1],
      ['Who wrote "A Christmas Carol"?', 'Charles Dickens', 'Jane Austen', 'C.S. Lewis', 'Roald Dahl', 1],
      ['In which year was "A Christmas Carol" first published?', '1843', '1901', '1776', '1812', 2],
      ['What is the main ingredient of traditional mincemeat today?', 'Dried fruit', 'Minced beef', 'Chocolate', 'Potatoes', 1],
      ['Which plant is "kissed under" at Christmas?', 'Mistletoe', 'Ivy', 'Holly', 'Fir', 1],
      ['Which country started the tradition of the Advent calendar?', 'Germany', 'England', 'Ireland', 'Norway', 2],
      ['Rudolph the reindeer was first created to help sell what?', 'Department store goods', 'Fizzy drinks', 'Toys', 'Christmas cards', 2],
      ['Snow is white because…', 'Ice crystals scatter all colours of light', 'Clouds are white', 'Frozen water is white paint', 'It contains salt', 2],
    ],
    general: [
      ['What is the capital of Australia?', 'Canberra', 'Sydney', 'Melbourne', 'Perth', 1],
      ['Which is the largest planet in our solar system?', 'Jupiter', 'Saturn', 'Neptune', 'Earth', 1],
      ['What is the chemical symbol for gold?', 'Au', 'Ag', 'Gd', 'Go', 1],
      ['What is the chemical symbol for iron?', 'Fe', 'Ir', 'In', 'I', 2],
      ['Which is the largest ocean on Earth?', 'Pacific', 'Atlantic', 'Indian', 'Arctic', 1],
      ['What is the longest river in Ireland?', 'Shannon', 'Erne', 'Liffey', 'Bann', 1],
      ['What is the highest mountain in Northern Ireland?', 'Slieve Donard', 'Cuilcagh', 'Slieve Gullion', 'Sawel', 1],
      ['What is the largest freshwater lake in the UK and Ireland?', 'Lough Neagh', 'Lough Erne', 'Loch Ness', 'Lough Corrib', 1],
      ['The Giant\'s Causeway is made of columns of which rock?', 'Basalt', 'Granite', 'Marble', 'Chalk', 2],
      ['In which city was the Titanic built?', 'Belfast', 'Liverpool', 'Glasgow', 'Southampton', 1],
      ['How many bones are in an adult human body?', '206', '186', '256', '300', 1],
      ['Which planet is closest to the Sun?', 'Mercury', 'Venus', 'Mars', 'Earth', 1],
      ['Which gas do plants absorb for photosynthesis?', 'Carbon dioxide', 'Oxygen', 'Nitrogen', 'Helium', 1],
      ['What is the largest animal ever known to have lived?', 'Blue whale', 'T. rex', 'African elephant', 'Megalodon', 1],
      ['What is the fastest land animal?', 'Cheetah', 'Lion', 'Pronghorn', 'Greyhound', 1],
      ['Who painted the Mona Lisa?', 'Leonardo da Vinci', 'Michelangelo', 'Picasso', 'Van Gogh', 1],
      ['How many players does a rugby union team have on the pitch?', '15', '13', '11', '7', 1],
      ['How many players does a hockey team have on the pitch?', '11', '10', '12', '9', 1],
      ['How many rings are on the Olympic flag?', '5', '4', '6', '7', 1],
      ['What is 1010 in binary as a normal (denary) number?', '10', '5', '12', '1010', 2],
      ['What does CPU stand for?', 'Central Processing Unit', 'Computer Power Unit', 'Central Program Utility', 'Core Processing Upload', 1],
      ['What does HTML stand for?', 'HyperText Markup Language', 'High Tech Modern Language', 'Hyperlink Text Mode Link', 'Home Tool Markup Language', 2],
      ['How many bits are in one byte?', '8', '4', '10', '16', 1],
      ['Who invented the World Wide Web?', 'Tim Berners-Lee', 'Bill Gates', 'Steve Jobs', 'Alan Turing', 1],
      ['Which is the largest country in the world by area?', 'Russia', 'Canada', 'China', 'USA', 1],
      ['Which is the smallest country in the world?', 'Vatican City', 'Monaco', 'San Marino', 'Malta', 1],
      ['What is the currency of Japan?', 'Yen', 'Yuan', 'Won', 'Ringgit', 1],
      ['How many degrees do the angles in a triangle add up to?', '180', '360', '90', '270', 1],
      ['What are the three primary colours of light?', 'Red, green and blue', 'Red, yellow and blue', 'Cyan, magenta and yellow', 'Red, white and blue', 2],
      ['At what temperature does water freeze, in °F?', '32', '0', '100', '-10', 2],
      ['How many seconds are there in one hour?', '3600', '600', '6000', '360', 1],
      ['Who was the first person to walk on the Moon?', 'Neil Armstrong', 'Buzz Aldrin', 'Yuri Gagarin', 'Michael Collins', 1],
      ['Which planet is famous for its bright rings?', 'Saturn', 'Mars', 'Venus', 'Mercury', 1],
      ['Who is often called the first computer programmer?', 'Ada Lovelace', 'Marie Curie', 'Grace Hopper', 'Florence Nightingale', 2],
      ['Where did Alan Turing help break the Enigma code?', 'Bletchley Park', 'Cambridge', 'Greenwich', 'Belfast', 2],
      ['Author C.S. Lewis, who wrote the Narnia books, was born in which city?', 'Belfast', 'Dublin', 'London', 'Oxford', 1],
      ['Lord Kelvin, who gave his name to a temperature scale, was born in which city?', 'Belfast', 'Edinburgh', 'Manchester', 'Cork', 2],
      ['Poet Seamus Heaney won which famous prize?', 'The Nobel Prize in Literature', 'The Booker Prize', 'An Oscar', 'The Turner Prize', 1],
      ['Who discovered penicillin?', 'Alexander Fleming', 'Louis Pasteur', 'Isaac Newton', 'Charles Darwin', 2],
      ['How many continents are there?', '7', '5', '6', '8', 1],
      ['How many days are in a leap year?', '366', '365', '364', '367', 1],
      ['Which is the hardest natural substance?', 'Diamond', 'Gold', 'Iron', 'Quartz', 1],
      ['Which language has the most native speakers in the world?', 'Mandarin Chinese', 'English', 'Spanish', 'Hindi', 2],
      ['Light travels faster than sound.', 'True', 'False', null, null, 1],
      ['Bats are blind.', 'False', 'True', null, null, 1],
      ['A tomato is a fruit.', 'True', 'False', null, null, 1],
      ['Which part of the cell contains its genetic material?', 'Nucleus', 'Cell wall', 'Ribosome', 'Cytoplasm', 2],
      ['What is the powerhouse of the cell?', 'Mitochondria', 'Nucleus', 'Chloroplast', 'Vacuole', 2],
      ['What is H₂O more commonly called?', 'Water', 'Hydrogen', 'Salt', 'Oxygen', 1],
      ['Which famous scientist developed the theory of relativity?', 'Albert Einstein', 'Isaac Newton', 'Stephen Hawking', 'Galileo', 1],
    ],
    ergs: [
      ['Enniskillen Royal Grammar School was formed by joining Portora Royal School and which other school?', 'Collegiate Grammar School', 'St Michael\'s College', 'Mount Lourdes', 'Royal School Dungannon', 1],
      ['Portora Royal School was founded by a Royal Charter from which king?', 'James I', 'Henry VIII', 'Charles II', 'William III', 2],
      ['In which century was Portora Royal School founded?', '17th century (1600s)', '15th century (1400s)', '19th century (1800s)', '20th century (1900s)', 2],
      ['Which famous writer of "The Importance of Being Earnest" was a Portora pupil?', 'Oscar Wilde', 'C.S. Lewis', 'James Joyce', 'W.B. Yeats', 1],
      ['Which Nobel Prize-winning playwright, who wrote "Waiting for Godot", was a Portora pupil?', 'Samuel Beckett', 'George Bernard Shaw', 'Brian Friel', 'Seamus Heaney', 2],
      ['Enniskillen is the county town of which county?', 'Fermanagh', 'Tyrone', 'Cavan', 'Leitrim', 1],
      ['Enniskillen sits between Upper and Lower Lough…', 'Erne', 'Neagh', 'Foyle', 'Melvin', 1],
      ['Enniskillen is often called the "_____ town".', 'Island', 'Castle', 'Market', 'Bridge', 1],
      ['What is the name of the famous gate tower of Enniskillen Castle?', 'The Watergate', 'The Lakegate', 'The Erne Tower', 'The Keep Arch', 2],
      ['Which famous Fermanagh caves are part of a UNESCO Global Geopark?', 'Marble Arch Caves', 'Crag Cave', 'Aillwee Cave', 'Mitchelstown Cave', 1],
      ['Devenish Island on Lough Erne is famous for what?', 'A monastic site with a round tower', 'A Viking longship', 'A lighthouse', 'A Norman castle', 1],
      ['The Fermanagh village of Belleek is famous for making what?', 'Pottery', 'Whiskey', 'Linen', 'Crystal glass', 1],
      ['Which county does Fermanagh NOT border?', 'Antrim', 'Tyrone', 'Cavan', 'Leitrim', 1],
      ['What is the highest point in County Fermanagh, home of the "Stairway to Heaven" boardwalk?', 'Cuilcagh', 'Slieve Donard', 'Benbulbin', 'Sawel', 1],
      ['Of the six counties of Northern Ireland, which is the only one that does not touch Lough Neagh?', 'Fermanagh', 'Tyrone', 'Armagh', 'Down', 2],
      ['Boa Island on Lough Erne is famous for an ancient stone figure with how many faces?', '2', '3', '4', '1', 2],
      ['Castle Coole and Florence Court, near Enniskillen, are cared for by which organisation?', 'The National Trust', 'English Heritage', 'The OPW', 'The Royal Family', 1],
      ['The Royal Inniskilling Fusiliers took their name from which town?', 'Enniskillen', 'Inniskeen', 'Inishowen', 'Inistioge', 1],
      ['Which river flows through Enniskillen?', 'The Erne', 'The Foyle', 'The Bann', 'The Lagan', 1],
    ],
  };

  // Odd one out: [items, oddIndex, level]
  const ODD = [
    [['Mercury', 'Venus', 'The Sun', 'Mars'], 2, 1],
    [['Whale', 'Dolphin', 'Shark', 'Seal'], 2, 1],
    [['2', '3', '5', '9'], 3, 1],
    [['Holly', 'Ivy', 'Mistletoe', 'Daffodil'], 3, 1],
    [['Python', 'Java', 'Cobra', 'C#'], 2, 2],
    [['Triangle', 'Square', 'Cube', 'Pentagon'], 2, 1],
    [['Belfast', 'Enniskillen', 'Dublin', 'Derry'], 2, 1],
    [['Copper', 'Iron', 'Oxygen', 'Zinc'], 2, 2],
    [['Violin', 'Cello', 'Trumpet', 'Harp'], 2, 1],
    [['RAM', 'ROM', 'Cache', 'Mouse'], 3, 2],
    [['Stollen', 'Panettone', 'Mince pie', 'Pizza'], 3, 1],
    [['16', '25', '36', '48'], 3, 1],
    [['Spain', 'Peru', 'France', 'Italy'], 1, 1],
    [['Hexagon', 'Octagon', 'Pentagon', 'Circle'], 3, 1],
    [['Comet', 'Cupid', 'Dasher', 'Pluto'], 3, 1],
    [['Keyboard', 'Mouse', 'Microphone', 'Monitor'], 3, 2],
    [['Oak', 'Ash', 'Pine', 'Rose'], 3, 1],
    [['Shakespeare', 'Dickens', 'Austen', 'Newton'], 3, 1],
    [['Rugby', 'Hurling', 'Hockey', 'Chess'], 3, 1],
    [['7', '11', '13', '21'], 3, 2],
    [['Granite', 'Basalt', 'Marble', 'Plastic'], 3, 1],
    [['Lough Erne', 'Lough Neagh', 'Loch Ness', 'River Shannon'], 3, 2],
    [['Bit', 'Byte', 'Kilobyte', 'Kilogram'], 3, 1],
    [['Penguin', 'Ostrich', 'Emu', 'Eagle'], 3, 2],
  ];

  const WORDS = {
    1: ['SNOW', 'STAR', 'GIFT', 'BELL', 'TREE', 'SLED', 'HOLLY', 'ROBIN', 'ANGEL', 'CAROL', 'ELVES', 'FROST', 'SANTA', 'TOYS', 'SOCK', 'JOLLY', 'MERRY', 'CANDY', 'SNOWMAN', 'TINSEL', 'SLEIGH', 'WREATH', 'COOKIE', 'BAUBLE', 'TURKEY', 'PRESENT'],
    2: ['REINDEER', 'MISTLETOE', 'SNOWFLAKE', 'CHIMNEY', 'STOCKING', 'GINGERBREAD', 'NUTCRACKER', 'DECEMBER', 'ORNAMENT', 'CHRISTMAS', 'ICICLE', 'POINSETTIA', 'FESTIVE', 'CRACKER', 'PUDDING', 'LANTERN', 'NATIVITY', 'TOBOGGAN', 'SNOWBALL', 'CELEBRATE', 'EVERGREEN', 'MINCEMEAT', 'WINTERTIME', 'CANDLELIGHT'],
  };

  const EMOJI = ['🎄', '🎁', '⛄', '⭐', '🔔', '🦌', '🍪', '🧦', '🎅', '🕯️', '🍬', '❄️'];

  const JOKES = [
    ['What do you call a snowman with a six-pack?', 'An abdominal snowman!'],
    ['Why was the snowman looking through the carrots?', 'He was picking his nose!'],
    ['What do elves learn at school?', 'The elf-abet!'],
    ['What do you get if you cross a bell with a skunk?', 'Jingle smells!'],
    ['Why did the turkey join the band?', 'Because it had the drumsticks!'],
    ['What is a snowman\'s favourite breakfast?', 'Frosted Flakes… or ice crispies!'],
    ['How does a snowman get around?', 'By riding an icicle!'],
    ['What do you call Santa\'s helpers?', 'Subordinate clauses!'],
    ['What falls at the North Pole but never gets hurt?', 'Snow!'],
    ['Why is it getting harder to buy Advent calendars?', 'Their days are numbered!'],
    ['What do reindeer hang on their Christmas trees?', 'Horn-aments!'],
    ['What did the stamp say to the Christmas card?', 'Stick with me and we\'ll go places!'],
    ['Why don\'t crabs give presents?', 'Because they\'re shellfish!'],
    ['Which reindeer has the cleanest antlers?', 'Comet!'],
    ['What do you call a cat on the beach at Christmas?', 'Sandy Claws!'],
    ['What did one snowman say to the other?', 'Can you smell carrots?'],
    ['What is green, covered in tinsel and goes "ribbit"?', 'A mistle-toad!'],
    ['What does Santa do with fat elves?', 'Sends them to an elf farm!'],
    ['Why did the computer catch a cold at Christmas?', 'It left its Windows open!'],
    ['How do you know Santa is good at karate?', 'He has a black belt!'],
  ];

  // Great Minds: opinion questions — no right answer, teams try to agree
  const OPINIONS = [
    ['Best part of Christmas dinner?', ['Turkey', 'Roast potatoes', 'Pigs in blankets', 'Sprouts']],
    ['Best Christmas dessert?', ['Christmas pudding', 'Mince pies', 'Yule log', 'Trifle']],
    ['Best way to spend Christmas Day afternoon?', ['Film on the sofa', 'Board games', 'A walk in the cold', 'A nap']],
    ['Which Christmas job would you pick?', ['Santa', 'Elf', 'Reindeer', 'Snowman']],
    ['Best Christmas tree topper?', ['Star', 'Angel', 'Bow', 'Snowflake']],
    ['Best snow day activity?', ['Snowball fight', 'Sledging', 'Building a snowman', 'Staying inside']],
    ['Best Christmas drink?', ['Hot chocolate', 'Fizzy orange', 'Eggnog', 'Tea']],
    ['Which reindeer would you be?', ['Rudolph', 'Dasher', 'Blitzen', 'Comet']],
    ['Best colour for Christmas lights?', ['Warm white', 'Multicolour', 'Blue', 'Red']],
    ['When should the tree go up?', ['1 December', 'Mid-December', 'Christmas Eve', 'November!']],
    ['Best Christmas cracker prize?', ['Paper hat', 'The joke', 'Tiny toy', 'Pulling it!']],
    ['Best chocolate in the tin?', ['Caramel one', 'Strawberry one', 'Orange one', 'Toffee one']],
    ['Best winter weather?', ['Snow', 'Frosty and sunny', 'Stormy', 'Rain (Fermanagh classic)']],
    ['Best Christmas jumper design?', ['Reindeer', 'Snowflakes', 'Santa', 'Light-up']],
    ['Best Christmas smell?', ['Pine tree', 'Gingerbread', 'Roast dinner', 'Cinnamon']],
    ['Present you\'d most like?', ['Games console', 'Clothes', 'Books', 'Surprise me']],
    ['Best Christmas activity at school?', ['Carol service', 'Christmas jumper day', 'Class party', 'Snowball Showdown!']],
    ['Best Christmas sound?', ['Sleigh bells', 'Carols', 'Crackers popping', 'Wrapping paper']],
    ['Best Christmas character?', ['Santa', 'The Grinch', 'Rudolph', 'Frosty']],
    ['Best stocking filler?', ['Chocolate coins', 'Satsuma', 'Socks', 'Sweets']],
    ['Best way to open presents?', ['Rip it open', 'Carefully peel the tape', 'Shake it first', 'Save it for last']],
    ['Best Christmas breakfast?', ['Pancakes', 'Fry', 'Cereal', 'Chocolate (it is Christmas)']],
    ['Best place for Christmas holidays?', ['At home', 'Snowy mountains', 'A hot beach', 'Lapland']],
    ['Best time to wake up on Christmas morning?', ['5 am', '7 am', '9 am', 'Midday']],
  ];

  // Characters: every pupil picks one. Each has a small perk that makes them play differently.
  const CHARACTERS = [
    { id: 'penguin', emoji: '🐧', name: 'Pip the Penguin', perk: 'Slippery', desc: '30% chance to dodge snowball raids' },
    { id: 'elf', emoji: '🧝', name: 'Jingle the Elf', perk: 'Crafty', desc: 'Elf shields block TWO raids' },
    { id: 'reindeer', emoji: '🦌', name: 'Dash the Reindeer', perk: 'Speedy', desc: '+15% snowflakes from presents' },
    { id: 'frosty', emoji: '⛄', name: 'Frosty', perk: 'Chill', desc: 'The Grinch only takes half from you' },
    { id: 'fox', emoji: '🦊', name: 'Ember the Fox', perk: 'Sly', desc: 'Your raids steal 25% instead of 20%' },
    { id: 'owl', emoji: '🦉', name: 'Hoot the Owl', perk: 'Wise', desc: 'Streaks pay almost double' },
    { id: 'santa', emoji: '🎅', name: 'Little Nick', perk: 'Generous', desc: 'Team gifts are 50% bigger' },
    { id: 'squirrel', emoji: '🐿️', name: 'Nutmeg the Squirrel', perk: 'Hoarder', desc: 'Jackpots are 2.5× more likely' },
    { id: 'robot', emoji: '🤖', name: 'Bolt the Toy Robot', perk: 'Lucky', desc: 'No lumps of coal, half the Grinches' },
  ];
  const REACTIONS = ['🎉', '😂', '😱', '🔥', '👏', '❄️', '😈', '❤️'];
  function character(id) { for (let i = 0; i < CHARACTERS.length; i++) if (CHARACTERS[i].id === id) return CHARACTERS[i]; return CHARACTERS[0]; }

  // Small seeded random generator so every pupil gets the same sequence in a team game
  function seeded(seed) {
    let a = seed >>> 0;
    return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ---------- helpers ----------
  function rnd(rng, n) { return Math.floor(rng() * n); }
  function pick(rng, arr) { return arr[rnd(rng, arr.length)]; }
  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = rnd(rng, i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function uniqueNums(rng, correct, spreadFn, n) {
    const set = new Set([correct]);
    let guard = 0;
    while (set.size < n && guard++ < 200) {
      const v = spreadFn();
      if (Number.isFinite(v) && v !== correct) set.add(v);
    }
    let k = 1;
    while (set.size < n) { set.add(correct + k * 7 + 1); k++; }
    return Array.from(set);
  }
  function mc(rng, prompt, correct, wrongs, extra) {
    const opts = shuffle(rng, [correct].concat(wrongs).map(String));
    return Object.assign({ prompt: prompt, options: opts, answer: opts.indexOf(String(correct)) }, extra || {});
  }
  function lvlOk(level, difficulty) {
    if (difficulty === 'junior') return level === 1;
    return true; // senior & mixed see all
  }

  // ---------- generators ----------
  const GEN = {};

  GEN.quiz = function (rng, difficulty, custom, cats) {
    let pool = [];
    const useCats = cats && cats.length ? cats : ['xmas', 'general', 'ergs'];
    useCats.forEach(function (c) { (QUIZ[c] || []).forEach(function (q) { if (lvlOk(q[5], difficulty)) pool.push(q); }); });
    if (difficulty === 'senior') {
      const hard = pool.filter(function (q) { return q[5] === 2; });
      if (hard.length && rng() < 0.5) pool = hard;
    }
    if (custom && custom.length && (rng() < 0.6 || !pool.length)) pool = custom;
    const q = pick(rng, pool);
    const wrongs = [q[2], q[3], q[4]].filter(function (w) { return w !== null && w !== undefined && w !== ''; });
    if (q[1] === 'True' || q[1] === 'False') {
      return { kind: 'quiz', title: 'True or false?', prompt: q[0], options: ['True', 'False'], answer: q[1] === 'True' ? 0 : 1 };
    }
    return mc(rng, q[0], q[1], wrongs, { kind: 'quiz', title: 'Quiz' });
  };

  GEN.maths = function (rng, difficulty) {
    const senior = difficulty === 'senior' || (difficulty === 'mixed' && rng() < 0.4);
    let prompt, ans, spread;
    const t = rnd(rng, senior ? 7 : 4);
    if (!senior) {
      if (t === 0) { const a = 12 + rnd(rng, 80), b = 5 + rnd(rng, 60); prompt = a + ' + ' + b; ans = a + b; }
      else if (t === 1) { const a = 40 + rnd(rng, 60), b = 3 + rnd(rng, 35); prompt = a + ' − ' + b; ans = a - b; }
      else if (t === 2) { const a = 2 + rnd(rng, 11), b = 2 + rnd(rng, 11); prompt = a + ' × ' + b; ans = a * b; }
      else { const b = 2 + rnd(rng, 10), r = 2 + rnd(rng, 11); prompt = (b * r) + ' ÷ ' + b; ans = r; }
      spread = function () { return ans + (rnd(rng, 2) ? 1 : -1) * (1 + rnd(rng, 10)); };
    } else {
      if (t === 0) { const p = pick(rng, [10, 20, 25, 50, 75, 5, 15]), n = (2 + rnd(rng, 18)) * 20; prompt = p + '% of ' + n; ans = n * p / 100; }
      else if (t === 1) { const a = 11 + rnd(rng, 15); prompt = a + '²'; ans = a * a; }
      else if (t === 2) { const x = 2 + rnd(rng, 12), a = 2 + rnd(rng, 8), b = 1 + rnd(rng, 20); prompt = 'Solve: ' + a + 'x + ' + b + ' = ' + (a * x + b) + '. What is x?'; ans = x; }
      else if (t === 3) { const a = -20 + rnd(rng, 15), b = 5 + rnd(rng, 25); prompt = '(' + a + ') + ' + b; ans = a + b; }
      else if (t === 4) { const a = 2 + rnd(rng, 9), b = 2 + rnd(rng, 9), c = 2 + rnd(rng, 9); prompt = a + ' + ' + b + ' × ' + c; ans = a + b * c; }
      else if (t === 5) { const a = 12 + rnd(rng, 30), b = 3 + rnd(rng, 9); prompt = a + ' × ' + b; ans = a * b; }
      else { const r = 4 + rnd(rng, 12); prompt = '√' + (r * r); ans = r; }
      spread = function () { return ans + (rnd(rng, 2) ? 1 : -1) * (1 + rnd(rng, Math.max(4, Math.round(Math.abs(ans) * 0.2)))); };
    }
    const opts = uniqueNums(rng, ans, spread, 4);
    return mc(rng, prompt.indexOf('Solve') === 0 ? prompt : prompt + ' = ?', ans, opts.slice(1), { kind: 'maths', title: 'Quick maths' });
  };

  function scramble(rng, w) {
    let s = w, guard = 0;
    while (s === w && guard++ < 20) s = shuffle(rng, w.split('')).join('');
    return s;
  }
  GEN.words = function (rng, difficulty) {
    if (rng() < 0.4) {
      let pool = ODD.filter(function (o) { return lvlOk(o[2], difficulty); });
      const o = pick(rng, pool);
      const opts = shuffle(rng, o[0]);
      return { kind: 'odd', title: 'Odd one out', prompt: 'Which is the odd one out?', options: opts, answer: opts.indexOf(o[0][o[1]]) };
    }
    const lvl = difficulty === 'junior' ? 1 : difficulty === 'senior' ? 2 : (rng() < 0.5 ? 1 : 2);
    const list = WORDS[lvl];
    const word = pick(rng, list);
    const others = shuffle(rng, list.filter(function (w) { return w !== word; })).sort(function (a, b) {
      return Math.abs(a.length - word.length) - Math.abs(b.length - word.length);
    }).slice(0, 3);
    return mc(rng, scramble(rng, word), word, others, { kind: 'scramble', title: 'Unscramble the word', big: true });
  };

  GEN.brain = function (rng, difficulty) {
    if (rng() < 0.5) {
      const n = difficulty === 'junior' ? 4 : difficulty === 'senior' ? 6 : 5;
      const seq = shuffle(rng, EMOJI).slice(0, n);
      const pos = rnd(rng, n);
      const wrongs = shuffle(rng, EMOJI.filter(function (e) { return e !== seq[pos]; })).slice(0, 3);
      const ord = ['1st', '2nd', '3rd', '4th', '5th', '6th'][pos];
      return mc(rng, 'Which emoji was ' + ord + '?', seq[pos], wrongs, { kind: 'memory', title: 'Memory flash', seq: seq, emojiOptions: true });
    }
    const target = pick(rng, EMOJI);
    const total = difficulty === 'junior' ? 12 : 16 + rnd(rng, 5);
    const count = 2 + rnd(rng, difficulty === 'junior' ? 5 : 7);
    const others = EMOJI.filter(function (e) { return e !== target; });
    const grid = [];
    for (let i = 0; i < count; i++) grid.push(target);
    while (grid.length < total) grid.push(pick(rng, others));
    const opts = uniqueNums(rng, count, function () { return Math.max(0, count + (rnd(rng, 2) ? 1 : -1) * (1 + rnd(rng, 3))); }, 4);
    return mc(rng, 'How many ' + target + ' can you count?', count, opts.slice(1), { kind: 'count', title: 'Quick count', grid: shuffle(rng, grid) });
  };

  GEN.reflex = function (rng, difficulty) {
    const zone = difficulty === 'junior' ? 0.22 : difficulty === 'senior' ? 0.14 : 0.18;
    const start = 0.15 + rng() * (0.85 - zone - 0.15);
    const speed = difficulty === 'junior' ? 0.55 : difficulty === 'senior' ? 0.85 : 0.7; // sweeps per second
    return { kind: 'reflex', title: 'Sleigh stop!', prompt: 'Stop the sleigh in the gold zone!', zoneStart: start, zoneEnd: start + zone, speed: speed };
  };

  const TYPE_WEIGHTS = { quiz: 30, maths: 20, words: 20, brain: 15, reflex: 15 };

  function makeChallenge(rng, settings, opts) {
    opts = opts || {};
    const types = Object.keys(TYPE_WEIGHTS).filter(function (k) {
      if (!settings.types || settings.types[k] === undefined) return true;
      return !!settings.types[k];
    }).filter(function (k) { return !(opts.calm && k === 'reflex'); });
    const list = types.length ? types : ['maths'];
    let total = 0; list.forEach(function (k) { total += TYPE_WEIGHTS[k]; });
    let r = rng() * total, chosen = list[0];
    for (let i = 0; i < list.length; i++) { r -= TYPE_WEIGHTS[list[i]]; if (r < 0) { chosen = list[i]; break; } }
    if (opts.avoid && list.length > 1 && chosen === opts.avoid && rng() < 0.6) return makeChallenge(rng, settings, Object.assign({}, opts, { avoid: null }));
    const diff = settings.difficulty || 'mixed';
    const c = GEN[chosen](rng, diff, settings.custom, settings.cats);
    c.type = chosen;
    return c;
  }

  // Custom question parsing: one per line  "Question | correct | wrong | wrong | wrong"
  function parseCustom(text) {
    const out = [], errors = [];
    String(text || '').split(/\r?\n/).forEach(function (line, i) {
      const l = line.trim();
      if (!l || l.charAt(0) === '#') return;
      const parts = l.split('|').map(function (p) { return p.trim(); }).filter(function (p) { return p.length; });
      if (parts.length < 3) { errors.push('Line ' + (i + 1) + ': needs a question, the right answer and at least one wrong answer, split by |'); return; }
      const q = parts[0].slice(0, 200), right = parts[1].slice(0, 80), wrongs = parts.slice(2, 5).map(function (w) { return w.slice(0, 80); });
      if (wrongs.indexOf(right) !== -1) { errors.push('Line ' + (i + 1) + ': a wrong answer is the same as the right one'); return; }
      while (wrongs.length < 3) wrongs.push(null);
      out.push([q, right, wrongs[0], wrongs[1], wrongs[2], 1]);
    });
    return { questions: out, errors: errors };
  }

  const ADJ = ['Jolly', 'Merry', 'Frosty', 'Twinkly', 'Snowy', 'Sparkly', 'Cosy', 'Festive', 'Glittery', 'Toasty', 'Sneaky', 'Speedy', 'Mighty', 'Cheery', 'Fuzzy', 'Bouncy', 'Icy', 'Golden', 'Brave', 'Clever'];
  const NOUN = ['Penguin', 'Reindeer', 'Snowman', 'Elf', 'Robin', 'Pudding', 'Bauble', 'Cracker', 'Sprout', 'Polar Bear', 'Gingerbread', 'Snowflake', 'Owl', 'Fox', 'Husky', 'Candle', 'Stocking', 'Walrus', 'Yeti', 'Hedgehog'];
  // Famous family-film characters, numbered like "Kevin the Minion #106"
  const FILM = ['Buzz Lightyear', 'Woody', 'Elsa', 'Olaf', 'Anna', 'Shrek', 'Donkey', 'Nemo', 'Dory', 'Simba', 'Pumbaa', 'Stitch', 'Moana', 'Maui',
    'Kevin the Minion', 'Bob the Minion', 'Stuart the Minion', 'Gru', 'Paddington', 'Wallace', 'Gromit', 'Yoda', 'Chewbacca', 'R2-D2', 'Dobby', 'Hermione',
    'Gandalf', 'Mario', 'Luigi', 'Sonic', 'Baby Groot', 'Winnie the Pooh', 'Rapunzel', 'Buddy the Elf', 'Kevin McCallister', 'Wonka', 'Matilda',
    'Po the Panda', 'Toothless', 'Lightning McQueen', 'Mater', 'WALL-E', 'Remy', 'Mike Wazowski', 'Sulley', 'Baymax', 'Puss in Boots', 'Mr Bean',
    'Scrat', 'Sid the Sloth', 'Marty the Zebra', 'King Julien', 'Gingy', 'Ralph', 'Vanellope', 'Bolt', 'Kung Fu Panda', 'Totoro', 'E.T.', 'Hedwig'];
  const SILLY_TITLE = ['Captain', 'Sir', 'Lady', 'Professor', 'Doctor', 'Agent', 'Baron', 'Duchess', 'Count', 'Major', 'Chief', 'Grandmaster'];
  const SILLY_NAME = ['Wobblebottom', 'Snowpants', 'Tinselworth', 'McJingles', 'Puddingface', 'Fluffernutter', 'Sockington', 'Noodle', 'Biscuit', 'Waffles',
    'Jellybean', 'Sprout', 'Crumpet', 'Fizzwhistle', 'Snugglesworth', 'Bananas', 'Pickles', 'Twinkletoes', 'Marshmallow', 'Gingersnap', 'Sparkleboots', 'Custard'];
  const NUMBERED = ['Minion', 'Elf', 'Snowman', 'Sprout', 'Penguin', 'Reindeer', 'Gingerbread', 'Bauble', 'Pudding', 'Yeti', 'Cracker', 'Robin'];
  function funName(rng, theme) {
    let n = 1 + Math.floor(rng() * 199);
    while (/69|420|666/.test(String(n))) n = 1 + Math.floor(rng() * 199); // keep numbers innocent
    if (theme === 'film') return pick(rng, FILM) + ' #' + n;
    if (theme === 'funny') return rng() < 0.5 ? pick(rng, NUMBERED) + ' #' + n : pick(rng, SILLY_TITLE) + ' ' + pick(rng, SILLY_NAME);
    return pick(rng, ADJ) + ' ' + pick(rng, NOUN);
  }
  // Teacher's "cheeky" names for pupils who try to be funny — playful, never humiliating
  const CHEEKY = ['Sir Behaves-a-Lot', 'Lady Behaves-a-Lot', 'Captain Sensible', 'Little Angel', 'Model Pupil', 'Best Behaviour', 'Good as Gold',
    'Halo Polisher', 'Teacher\'s Helper', 'Very Sensible Elf', 'Apology Penguin', 'Reformed Grinch', 'Grinch-in-Training', 'Nice List Hopeful',
    'Naughty List Escapee', 'Lump of Coal', 'Soggy Sprout', 'Brussels Sprout', 'Elf on the Shelf', 'Santa Is Watching', 'Polite Pudding',
    'Tinsel Tidier', 'Homework Hero', 'Quiet as a Mouse', 'Sensible Snowman', 'Angelic Elf', 'Mr Manners', 'Ms Manners', 'Golden Halo', 'Sorry Snowman'];
  function cheekyName(rng) { return pick(rng, CHEEKY); }
  const NAME_THEMES = { festive: '🎄 Festive', film: '🎬 Film characters', funny: '🤪 Funny names' };

  // ===== Name filter =====
  // Typed names are checked after undoing common disguises: 1337 spelling, spaces/dots between
  // letters, stretched letters (fuuuck), accents and look-alike letters, and backwards spelling.
  // BAD_PARTS are blocked anywhere in the squashed name; BAD_WORDS only when they stand alone
  // (so "Dickens", "Hancock", "Cassie", "Scunthorpe-style" clashes are kept to a minimum).
  const BAD_PARTS = [
    // swearing
    'fuck', 'fuk', 'fck', 'phuck', 'phuk', 'fvck', 'shit', 'shite', 'cunt', 'bitch', 'wank', 'twat', 'bastard', 'bollock', 'bellend', 'tosser', 'dickhead', 'knobhead', 'dickface',
    'motherf', 'arsehole', 'asshole', 'bumhole', 'butthole', 'shag', 'jizz', 'spunk', 'cocksuck', 'dipshit', 'shithead', 'piss',
    // sexual / body
    'pussy', 'porn', 'slut', 'whore', 'nonce', 'paedo', 'pedo', 'rapist', 'molest', 'orgasm', 'vagina', 'penis', 'testicle', 'scrotum', 'condom', 'dildo',
    'vibrator', 'blowjob', 'handjob', 'rimjob', 'boner', 'horny', 'milf', 'dilf', 'gilf', 'sexy', 'nipple', 'boob', 'titty', 'titties', 'ballsack', 'nutsack',
    'ballsdeep', 'erection', 'semen', 'sperm', 'pube', 'schlong', 'todger', 'minge', 'punani', 'weiner', 'wiener', 'peepee', 'weewee', 'thicc', 'booty',
    // classic joke / innuendo names and memes
    'mikehunt', 'mikerotch', 'mikeoxlong', 'mikelitoris', 'hughjass', 'hughjazz', 'hughjanus', 'hughmungus', 'bendover', 'benderover', 'philmccracken', 'philmcrackin',
    'seymourbutt', 'hugginkiss', 'ivanatinkle', 'harryballs', 'harrybutt', 'moelester', 'waynekerr', 'jackmeoff', 'jackoff', 'jerkoff', 'dixienormous',
    'dixnormous', 'jablowme', 'blowme', 'suckme', 'deeznut', 'deznut', 'ligma', 'sugma', 'bofa', 'sawcon', 'joemama', 'yomama', 'yomomma', 'urmom', 'urmum',
    'yourmom', 'yourmum', 'yermum', 'sixtynine', 'fourtwenty', 'imagay', 'iamgay', 'heisgay', 'isgay', 'gayboy', 'gaylord', 'teacherisgay',
    // hate, slurs, violence
    'nigg', 'niga', 'faggot', 'fagot', 'retard', 'spastic', 'spacker', 'tranny', 'lesbo', 'downie', 'gyppo', 'pikey', 'nazi', 'hitler', 'kkk', 'isis',
    'jihad', 'terrorist', 'killyourself', 'killurself', 'suicide', 'selfharm',
    // Northern Ireland sectarian
    'taig', 'fenian', 'papist', 'kafflick', 'orangebastard', 'upthera', 'tiocfaidh', 'killalltaigs', 'proddybastard',
  ];
  const BAD_WORDS = ['dick', 'cock', 'arse', 'ass', 'sex', 'tits', 'tit', 'knob', 'nob', 'prick', 'fag', 'poo', 'poop', 'willy', 'boobs', 'bum', 'butt', 'butts', 'cum',
    'anal', 'anus', 'fanny', 'muff', 'jugs', 'pp', 'gay', 'homo', 'queer', 'dyke', 'coon', 'chink', 'spic', 'kike', 'wog', 'tard', 'mong', 'spaz', 'rape',
    'paki', 'hun', 'huns', 'prod', 'prods', 'uvf', 'uda', 'uff', 'inla', 'nuts', 'balls', 'kys', 'shart', 'fart', 'farts', 'bj', 'stfu', 'wtf', 'omfg',
    'naked', 'nude', 'nudes', 'kiss', 'sus', 'simp', 'pervert', 'perv', 'drugs', 'weed', 'crack', 'cocaine', 'vape', 'stoner', 'killer', 'kill', 'die'];
  const BAD_NUMBERS = ['69', '420', '666', '8008', '58008', '5318008', '80085', '1488'];
  const HOMO = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'х': 'x', 'у': 'y', 'і': 'i', 'ј': 'j', 'ѕ': 's', 'ԁ': 'd', 'ɡ': 'g', 'ν': 'v', 'κ': 'k', 'τ': 't', 'ο': 'o', 'α': 'a', 'ß': 'ss', 'æ': 'ae', 'ø': 'o', 'ł': 'l', 'đ': 'd', 'ı': 'i', 'ƒ': 'f', 'ſ': 's', 'ŧ': 't', 'ħ': 'h', 'ŋ': 'n', 'ð': 'd', 'þ': 'p', 'ɑ': 'a', 'ɛ': 'e', 'ɪ': 'i', 'ʊ': 'u' };
  function collapse(s) { return s.replace(/(.)\1+/g, '$1'); }
  function normalVariants(raw) {
    let s = String(raw).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    s = s.replace(/(^|[\s#.,_-])\d+(?=$|[\s#.,_-])/g, '$1 '); // whole numbers are checked separately, not read as letters
    s = s.replace(/./g, function (c) { return HOMO[c] || c; });
    const base = { '0': 'o', '3': 'e', '4': 'a', '5': 's', '6': 'g', '7': 't', '8': 'b', '9': 'g', '@': 'a', '$': 's', '!': 'i', '+': 't', '€': 'e', '£': 'l', '(': 'c', '<': 'c', '¡': 'i' };
    const conv = function (oneAs, pipeAs) { return s.replace(/[0-9@$!+€£(<¡|]/g, function (c) { return c === '1' ? oneAs : c === '|' ? pipeAs : (base[c] || c); }); };
    const out = [];
    [conv('i', 'l'), conv('l', 'i')].forEach(function (v) {
      if (/[*?_]/.test(v)) 'aeiou'.split('').forEach(function (ch) { out.push(v.replace(/[*?_]/g, ch)); });
      else out.push(v);
    });
    return out;
  }
  // collapsed forms catch "fuuuck"; skip ones that collapse too short to be safe ("kkk" -> "k")
  const BAD_PARTS_C = BAD_PARTS.map(collapse).filter(function (x) { return x.length >= 4; });
  const BAD_WORDS_C = BAD_WORDS.map(collapse).filter(function (x) { return x.length >= 3; });
  const REVERSE_CHECK = ['fuck', 'shit', 'cunt', 'dick', 'cock', 'twat', 'wank', 'slut', 'nigg', 'porn', 'piss', 'boob', 'bitch'];
  function badName(raw) {
    const digits = String(raw).replace(/\D/g, '');
    if (BAD_NUMBERS.some(function (n) { return digits.indexOf(n) !== -1; })) return true;
    return normalVariants(raw).some(function (v) {
      const squashed = v.replace(/[^a-z]/g, '');
      const sq2 = collapse(squashed);
      if (BAD_PARTS.some(function (b) { return squashed.indexOf(b) !== -1; }) || BAD_PARTS_C.some(function (b) { return sq2.indexOf(b) !== -1; })) return true;
      const rev = squashed.split('').reverse().join('');
      if (REVERSE_CHECK.some(function (b) { return rev.indexOf(b) !== -1; })) return true;
      const words = v.split(/[^a-z]+/).filter(Boolean);
      // also treat single letters spaced out ("d i c k") as one word
      const joinedSingles = v.split(/[^a-z]+/).filter(Boolean).every(function (w) { return w.length === 1; }) ? [squashed] : [];
      return words.concat(joinedSingles).some(function (w) { return BAD_WORDS.indexOf(w) !== -1 || BAD_WORDS_C.indexOf(collapse(w)) !== -1; });
    });
  }
  // Teacher's own extra blocked words (staff nicknames, class in-jokes) — matched through the same disguises
  function matchesExtra(raw, list) {
    const words = (list || []).map(function (w) { return String(w).toLowerCase().replace(/[^a-z]/g, ''); }).filter(function (w) { return w.length >= 2; });
    if (!words.length) return false;
    return normalVariants(raw).some(function (v) { const sq = v.replace(/[^a-z]/g, ''), sq2 = collapse(sq); return words.some(function (w) { return sq.indexOf(w) !== -1 || sq2.indexOf(collapse(w)) !== -1; }); });
  }
  function cleanName(name, extra) {
    const n = String(name || '').replace(/[\u0000-\u001f<>&"​-‏⁠﻿]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    return { name: n, ok: n.length >= 1 && /[\p{L}]/u.test(n) && !badName(n) && !matchesExtra(n, extra) };
  }

  const Content = { CHEEKY: CHEEKY, cheekyName: cheekyName, badName: badName, NAME_THEMES: NAME_THEMES, CHARACTERS: CHARACTERS, REACTIONS: REACTIONS, character: character, OPINIONS: OPINIONS, seeded: seeded, QUIZ: QUIZ, ODD: ODD, WORDS: WORDS, EMOJI: EMOJI, JOKES: JOKES, makeChallenge: makeChallenge, parseCustom: parseCustom, funName: funName, cleanName: cleanName, shuffle: shuffle, GEN: GEN, TYPE_WEIGHTS: TYPE_WEIGHTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = Content; else root.Content = Content;
})(typeof window !== 'undefined' ? window : this);
