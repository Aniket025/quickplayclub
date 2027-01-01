// Each stop has three distinct Commons photos. Source and licence records are in credits.json.
// Coordinates use OpenStreetMap landmarks. The map covers central Bengaluru at 12.5 m per unit.
(function (root) {
  function spot(id, name, area, lat, lng, aliases, photos, views, hint, detail) {
    const x = Math.round(550 + (lng - 77.5985) * 8680);
    const y = Math.round(500 - (lat - 12.963) * 8848);
    return { id, name, area, lat, lng, x, y, aliases, photos, views, hint, detail };
  }

  const groups = [
    [ // City icons
      spot('bg7', 'Bangalore Palace', 'Vasanth Nagar', 12.99861, 77.59199,
        ['Bengaluru Palace', 'Bangalore Palace Grounds', 'Palace Grounds', 'Bengaluru Palace Grounds', 'ಬೆಂಗಳೂರು ಅರಮನೆ'],
        [123, 160, 197], ['Towers', 'Roofline', 'Courtyard'],
        'Think of the royal grounds just north of Vasanth Nagar.',
        'The round towers look different from every side. Look for the ivy climbing the stone.'),
      spot('fj4', 'Lalbagh Glass House', 'Lalbagh', 12.94980, 77.58656,
        ['Lalbagh', 'Lal Bagh Botanical Garden', 'Lalbagh Botanical Gardens', 'Lalbagh Garden', 'Glass House', 'Lalbagh Park', 'ಲಾಲ್‌ಬಾಗ್', 'ಗಾಜಿನ ಮನೆ'],
        [133, 170, 106], ['Side view', 'Under the roof', 'Front view'],
        'A flower show takes over this glass building in south Bengaluru.',
        'Follow the rows of iron arches. They meet under the central glass dome.'),
      spot('qk2', 'Vidhana Soudha', 'Ambedkar Veedhi', 12.97972, 77.59064,
        ['Vidhan Soudha', 'Vidhan Sabha', 'Vidhana Sabha', 'Karnataka Assembly', 'Karnataka Legislative Assembly', 'ವಿಧಾನ ಸೌಧ'],
        [143, 180, 116], ['From the gardens', 'Dome detail', 'At sunset'],
        'The state legislature meets here, across the road from the High Court.',
        'The central dome rises over a long row of columns facing the High Court.'),
      spot('fn8', 'Bangalore Fort', 'KR Market', 12.96290, 77.57578,
        ['Bengaluru Fort', 'Bangalore Kote', 'Bengaluru Kote', 'KR Market Fort', 'ಬೆಂಗಳೂರು ಕೋಟೆ'],
        [172, 108, 145], ['Courtyard', 'Stone carving', 'Gateway'],
        'Look near KR Market, a short walk from Tipu Sultan’s Summer Palace.',
        'The curve of the stone wall leads to the pink arches inside the fort.')
    ],
    [ // Shopping and getting around
      spot('vz3', 'MG Road Metro Station', 'MG Road', 12.97553, 77.60679,
        ['Mahatma Gandhi Road Metro Station', 'MG Road', 'MG Road Station', 'MG Road Metro', 'Mahatma Gandhi Road', 'Mahatma Gandhi Road Metro', 'ಎಂ ಜಿ ರಸ್ತೆ', 'ಮಹಾತ್ಮ ಗಾಂಧಿ ರಸ್ತೆ'],
        [163, 200, 136], ['Sculpture', 'After dark', 'From above'],
        'On the Purple Line, between Cubbon Park and Trinity.',
        'A sculpture made of electronic parts stands inside. From Barton Centre you can see the long curved station roof.'),
      spot('ck6', 'UB City', 'Vittal Mallya Road', 12.97231, 77.59594,
        ['UB City Mall', 'The Collection at UB City', 'The Collection', 'UB Tower', 'UB City Tower', 'ಯುಬಿ ಸಿಟಿ'],
        [153, 190, 126], ['Gallery', 'Look up', 'Skyline'],
        'This shopping complex is on Vittal Mallya Road, beside the stadium.',
        'Inside, the stone arches overlook the escalators. Outside, the tower stands above the surrounding blocks.'),
      spot('jt7', 'Mantri Square', 'Malleshwaram', 12.99158, 77.57058,
        ['Mantri Mall', 'Mantri Square Mall', 'Mantri Square Malleshwaram', 'Mantri Square Sampige Road', 'ಮಂತ್ರಿಸ್ಕ್ವೇರ್', 'ಮಂತ್ರಿ ಮಾಲ್'],
        [182, 118, 155], ['Top floor', 'Festive arch', 'Front entrance'],
        'The Green Line stops at this mall on Sampige Road.',
        'Upstairs the roof curves over the shops. Outside, a glass canopy projects over the entrance.'),
      spot('sp1', 'Orion Mall', 'Brigade Gateway', 13.01096, 77.55522,
        ['Orion', 'Orion Mall Rajajinagar', 'Orion Mall at Brigade Gateway', 'Brigade Gateway', 'Orion Mall Brigade Gateway', 'Orion Mall Malleshwaram', 'ಓರಿಯನ್ ಮಾಲ್'],
        [173, 109, 146], ['By night', 'Atrium', 'Lakeside'],
        'This mall shares a lake with the World Trade Center near Rajajinagar.',
        'A lakeside promenade runs between the mall and the office towers at Brigade Gateway.')
    ],
    [ // Parks and lakes
      spot('gd9', 'Ulsoor Lake', 'Halasuru', 12.98247, 77.61930,
        ['Halasuru Lake', 'Halasur Lake', 'Ulsoor', 'Halasuru', 'Ulsoor Kere', 'Halasuru Kere', 'ಹಲಸೂರು ಕೆರೆ'],
        [193, 129, 166], ['Sunset', 'At the railings', 'Island view'],
        'Look east of the centre, near the Madras Sappers and the Tamil Sangam.',
        'The little tree-covered islands are easier to spot in the daylight photo.'),
      spot('xa2', 'Cubbon Park', 'Central Bengaluru', 12.97417, 77.59341,
        ['Cubbon', 'Sri Chamarajendra Park', 'Chamarajendra Park', 'Cubbon Park Bandstand', 'ಕಬ್ಬನ್ ಪಾರ್ಕ್'],
        [183, 119, 156], ['Footbridge', 'Tree cover', 'Bandstand'],
        'The red State Central Library is inside this park.',
        'There are small bridges off the main paths. The red-roofed bandstand sits closer to the High Court.'),
      spot('ak3', 'Akka Mahadevi Park', 'Jayanagar', 12.92560, 77.58049,
        ['Akka Mahadevi', 'Akkamahadevi Park Jayanagar', 'Akka Mahadevi Udyana', 'ಅಕ್ಕಮಹಾದೇವಿ ಉದ್ಯಾನವನ', 'ಅಕ್ಕಮಹಾದೇವಿ ಪಾರ್ಕ್'],
        [192, 128, 165], ['Walking path', 'Play area', 'Stone lanterns'],
        'This Jayanagar park takes its name from a Kannada poet known as Akka.',
        'The path has green and yellow kerbs. Look for the small carved lanterns on either side of the paving stones.'),
      spot('nw8', 'Sankey Tank', 'Malleshwaram', 13.00999, 77.57486,
        ['Sankey Lake', 'Sankey', 'Sankey Tank Lake', 'Sankey Kere', 'ಸ್ಯಾಂಕಿ ಕೆರೆ'],
        [102, 139, 176], ['On the water', 'Look up', 'On the path'],
        'This reservoir sits between Malleshwaram and Sadashivanagar.',
        'The walkway follows the water past little shelters and low stone walls.')
    ],
    [ // Cafés, restaurants and theatre
      spot('tj5', 'Mavalli Tiffin Rooms', 'Lalbagh Road', 12.95517, 77.58552,
        ['MTR', 'MTR Lalbagh', 'MTR Lalbagh Road', 'Original MTR', 'MTR Restaurant', 'Mavalli Tiffin Room', 'Mavalli Tiffin Rooms Lalbagh Road', 'ಎಂ ಟಿ ಆರ್', 'ಮಾವಳ್ಳಿ ಟಿಫಿನ್ ರೂಮ್ಸ್'],
        [159, 122, 196], ['Coffee room', 'At the counter', 'Street view'],
        'A famous breakfast stop on Lalbagh Road. Three initials will do.',
        'This is the Lalbagh Road branch. Look for the little coffee room behind the dark doorway.'),
      spot('mt2', 'Seekers Café at St Anthony’s Friary', 'Hosur Road', 12.93030, 77.61430,
        ['Seekers Cafe', 'The Seekers Cafe', 'The Seekers Café', 'Seekers Café', 'Seekers', 'Seekers Cafe Koramangala', 'St Anthony’s Friary', 'St Antony’s Friary', 'St Anthony’s Friary Church', 'St Antony’s Friary Church', 'ಸೀಕರ್ಸ್ ಕೆಫೆ', 'ಸೀಕರ್ಸ್ ಕಫೆ'],
        [101, 138, 175], ['Tree table', 'On the grounds', 'Café counter'],
        'A little café in a friary on Hosur Road, near Christ University. Either name counts.',
        'A tiny wooden table wraps around a tree. The striped tower is in the same friary grounds.'),
      spot('pe3', 'Hard Rock Cafe', 'St Mark’s Road', 12.97618, 77.60159,
        ['Hard Rock Café', 'HRC', 'Hard Rock', 'Hard Rock Cafe St Marks Road', 'ಹಾರ್ಡ್ ರಾಕ್ ಕೆಫೆ'],
        [112, 149, 186], ['Guitar', 'Stone arches', 'On the wall'],
        'Guitars on the walls, stone arches outside. Think of the corner at St Mark’s Road.',
        'The old arched windows are easy to miss once you’ve seen the guitars.'),
      spot('cx8', 'Ranga Shankara', 'JP Nagar', 12.91161, 77.58708,
        ['Ranga Shankara Theatre', 'Ranga Shankar', 'Rangashankara Cafe', 'Ranga Shankara JP Nagar', 'ರಂಗ ಶಂಕರ'],
        [132, 169, 105], ['Lights', 'Outside', 'Café & stairs'],
        'This JP Nagar theatre has a café downstairs. The light sculpture marks its 20th year.',
        'The black staircase curls up above the café and lobby in this JP Nagar theatre.')
    ],
    [ // Local details
      spot('hj6', 'Bugle Rock Park', 'Basavanagudi', 12.94214, 77.56925,
        ['Bugle Rock', 'Bugle Rock Garden', 'Kahale Bande', 'Kahale Bande Park', 'ಬ್ಯೂಗಲ್ ರಾಕ್', 'ಕಹಳೆ ಬಂಡೆ'],
        [152, 189, 125], ['Banyan tree', 'Rocky lookout', 'Sculpture'],
        'A park beside the Bull Temple in Basavanagudi. Look for an instrument.',
        'That giant curved horn gives the park’s English name away.'),
      spot('rs5', 'Visvesvaraya Industrial and Technological Museum', 'Kasturba Road', 12.97522, 77.59643,
        ['VITM', 'Visvesvaraya Museum', 'Visvesvaraya', 'Visvesvaraya Science Museum', 'Visvesvaraya Industrial Museum', 'Visvesvaraya Technological Museum', 'Visvesvaraya Industrial and Technology Museum', 'Science Museum', 'ವಿಶ್ವೇಶ್ವರಯ್ಯ ವಸ್ತುಸಂಗ್ರಹಾಲಯ', 'ವಿಶ್ವೇಶ್ವರಯ್ಯ ಮ್ಯೂಸಿಯಂ'],
        [111, 148, 185], ['On display', 'Steam engine', 'Outside'],
        'This science museum near Cubbon Park is named after an engineer. Four initials will do.',
        'The old telephones are inside. The jet and the steam engine are on the museum grounds.'),
      spot('dk9', 'Freedom Park', 'Gandhi Nagar', 12.97741, 77.5819,
        ['Freedom Park Bangalore', 'Bangalore Central Jail', 'Old Central Jail', 'Central Jail', 'ಫ್ರೀಡಂ ಪಾರ್ಕ್'],
        [142, 179, 115], ['Under the trees', 'Tree-lined path', 'Inside the walls'],
        'This park near Majestic used to be the city’s central jail.',
        'Inside the former prison, rows of raised slabs still follow the old walls.'),
      spot('am4', 'Kanteerava Indoor Stadium', 'Sampangi Rama Nagar', 12.96883, 77.59127,
        ['Kanteerava', 'Kanteerava Stadium', 'Sree Kanteerava Stadium', 'Sree Kanteerava Indoor Stadium', 'Sri Kanteerava Stadium', 'Kanteerava Indoor', 'ಕಂಠೀರವ ಕ್ರೀಡಾಂಗಣ'],
        [162, 135, 199], ['From the stands', 'The roof', 'Through the trees'],
        'This indoor arena shares its grounds with a football stadium near UB City.',
        'The ribbed dome belongs to the indoor arena next to the outdoor track.')
    ]
  ];
  root.BeenHere = { groups, places: groups.flat() };
})(globalThis);
