// Bible journeys: the curated follow-along maps.
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

/* =========================
   BIBLE JOURNEYS
   Curated follow-along maps for passages where travel is part of the story.
   Accuracy rule: routes are teaching aids, not claims of exact GPS certainty.
   Keep each journey explicit and sourced by Scripture ranges instead of trying
   to infer routes from verse text automatically.
========================= */

const BIBLE_JOURNEYS = [
  {
    id: 'abraham-ur-to-canaan',
    title: 'Abraham\'s Journey to Canaan',
    subtitle: 'Ur to Haran to the land God promised',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 11, chTo: 13 }
    ],
    distance: 1100,
    mode: 'Caravan pace',
    days: '70-95 travel days',
    modern: 'Southern Iraq, Syria/Turkey border region, Lebanon/Israel/West Bank region',
    note: 'Ur, Haran, Shechem, Bethel, and Egypt are shown as a teaching route. Exact roads and stopping points are not preserved.',
    sources: [
      'Ur is most often identified with Tell el-Muqayyar in southern Iraq; an alternative northern Ur near Haran is argued by a minority of scholars.',
      'Haran (Genesis 11:31) sits on the Balikh River in southeastern Turkey, a known caravan hub on the route between Mesopotamia and the Levant.',
      'Caravans followed the watered Fertile Crescent arc rather than crossing the Arabian desert directly, which is why the line bends north through Haran.'
    ],
    points: [
      { ancient: 'Ur of the Chaldeans', modern: 'near Nasiriyah, Iraq', x: 82, y: 78, lat: 30.96, lon: 46.1 },
      { ancient: 'Haran', modern: 'near Şanlıurfa, Turkey', x: 56, y: 25, lat: 36.87, lon: 39.03 },
      { ancient: 'Shechem', modern: 'near Nablus, West Bank', x: 39, y: 55, lat: 32.21, lon: 35.28 },
      { ancient: 'Between Bethel and Ai', modern: 'central highlands, West Bank', x: 38, y: 60, lat: 31.93, lon: 35.23 },
      { ancient: 'Egypt', modern: 'Nile Delta, Egypt', x: 22, y: 77, lat: 30.8, lon: 31.3 }
    ],
    steps: [
      { label: 'Ur to Haran', ref: 'Genesis 11:31', copy: 'Terah takes Abram, Sarai, and Lot out from Ur toward Canaan, stopping in Haran.', miles: 600, at: 1 },
      { label: 'Haran to Canaan', ref: 'Genesis 12:1-6', copy: 'Abram obeys the call and enters Canaan, reaching Shechem.', miles: 430, at: 2 },
      { label: 'South through the land', ref: 'Genesis 12:8-9', copy: 'Abram moves toward Bethel/Ai and then the Negev.', miles: 70, at: 3 },
      { label: 'Down to Egypt', ref: 'Genesis 12:10', copy: 'Famine drives Abram temporarily toward Egypt.', miles: 250, at: 4 }
    ]
  },
  {
    id: 'exodus-egypt-to-sinai',
    title: 'The Exodus Route',
    subtitle: 'From slavery in Egypt toward Sinai and the wilderness',
    certainty: 'Highly debated',
    refs: [
      { book: 'EXO', chFrom: 12, chTo: 19 },
      { book: 'NUM', chFrom: 10, chTo: 14 }
    ],
    distance: 300,
    mode: 'Large mixed camp',
    days: 'Weeks of travel, then extended wilderness time',
    modern: 'Egypt and the Sinai region; exact mountain and sea-crossing locations are debated',
    note: 'This is a conservative schematic route. Exodus geography has several debated proposals, so the map emphasizes sequence, not certainty.',
    sources: [
      'The sea-crossing site is genuinely unsettled: proposals range from the Bitter Lakes / Reed Sea in the Egyptian isthmus to gulfs of the Red Sea.',
      'Mount Sinai has at least three serious candidates (traditional Jebel Musa, Jebel Sin Bisher, and northern Arabian sites); this map uses the traditional southern location.',
      'Rameses and Succoth are tied to eastern Delta sites (Qantir and Tell el-Maskhuta), but the wilderness stations between them are reconstructed from the itinerary in Numbers 33.'
    ],
    points: [
      { ancient: 'Rameses', modern: 'eastern Nile Delta, Egypt', x: 15, y: 15, lat: 30.8, lon: 31.83 },
      { ancient: 'Succoth', modern: 'eastern Delta region', x: 24, y: 23, lat: 30.55, lon: 32.1 },
      { ancient: 'The sea crossing', modern: 'Red Sea / Reed Sea (site debated)', x: 39, y: 37, lat: 30.1, lon: 32.55 },
      { ancient: 'Marah and Elim', modern: 'western Sinai (sites debated)', x: 55, y: 65, lat: 29.2, lon: 33.05 },
      { ancient: 'Mount Sinai', modern: 'Jebel Musa (traditional site)', x: 85, y: 85, lat: 28.54, lon: 33.97 }
    ],
    steps: [
      { label: 'Rameses to Succoth', ref: 'Exodus 12:37', copy: 'Israel sets out from Rameses on foot, a great company leaving Egypt.', miles: 30, at: 1 },
      { label: 'Toward the sea', ref: 'Exodus 14:1-2', copy: 'The Lord has them turn back and camp by the sea, where escape looks impossible.', miles: 60, at: 2 },
      { label: 'Through the sea', ref: 'Exodus 14:21-31', copy: 'The waters part, Israel crosses on dry ground, and the sea returns over Pharaoh\'s army.', at: 2 },
      { label: 'Marah and Elim', ref: 'Exodus 15:22-27', copy: 'Bitter water at Marah is made sweet; at Elim there are twelve springs and seventy palm trees.', miles: 70, at: 3 },
      { label: 'Mount Sinai', ref: 'Exodus 19:1-2', copy: 'In the third month they camp in front of the mountain in the Wilderness of Sinai.', miles: 100, at: 4 }
    ],
    alternates: [
      { label: 'Arabian Sinai view', reason: 'Some place the sea crossing at the Gulf of Aqaba and Mount Sinai in Arabia (Galatians 4:25), giving an eastern route across the gulf. The traditional southern Sinai is kept as the main line.', points: [{ ancient: 'Rameses', modern: 'eastern Nile Delta, Egypt', x: 20, y: 42, lat: 30.8, lon: 31.83 }, { ancient: 'Succoth', modern: 'eastern Delta region', x: 28, y: 47, lat: 30.55, lon: 32.1 }, { ancient: 'Gulf of Aqaba crossing', modern: 'Gulf of Aqaba (debated)', x: 77, y: 71, lat: 28.9, lon: 34.65 }, { ancient: 'Mount Sinai in Arabia', modern: 'NW Saudi Arabia (debated)', x: 88, y: 74, lat: 28.65, lon: 35.3 }] }
    ]
  },
  {
    id: 'ruth-moab-to-bethlehem',
    title: 'Ruth and Naomi Return',
    subtitle: 'From Moab back to Bethlehem',
    certainty: 'Approximate route',
    refs: [
      { book: 'RUT', chFrom: 1, chTo: 1 }
    ],
    distance: 60,
    mode: 'Walking',
    days: '4-7 travel days',
    modern: 'Jordan to the Bethlehem area',
    note: 'The route likely crossed rugged terrain around the Dead Sea/Jordan region. The line is simplified for clarity.',
    sources: [
      'Moab lay east of the Dead Sea in modern Jordan; the text does not name a specific Moabite town for Naomi, so a central location is used.',
      'A return from Moab would normally descend to the Jordan Valley, ford the river near Jericho, then climb the Judean hills to Bethlehem.',
      'The arrival "at the beginning of barley harvest" (Ruth 1:22) points to spring, which fits a walkable few-day journey.'
    ],
    points: [
      { ancient: 'Moab', modern: 'central Jordan', x: 85, y: 85, lat: 31.3, lon: 35.75 },
      { ancient: 'On the road to Judah', modern: 'Jordan Valley crossing', x: 53, y: 15, lat: 31.85, lon: 35.5 },
      { ancient: 'Bethlehem', modern: 'Bethlehem, West Bank', x: 15, y: 34, lat: 31.7, lon: 35.2 }
    ],
    steps: [
      { label: 'Leaving Moab', ref: 'Ruth 1:6-7', copy: 'Naomi begins the return after hearing the Lord has visited His people with food.', miles: 30, at: 0 },
      { label: 'Ruth clings to Naomi', ref: 'Ruth 1:14-18', copy: 'The journey becomes a covenant loyalty moment.', miles: 0, at: 1 },
      { label: 'Arrival in Bethlehem', ref: 'Ruth 1:19-22', copy: 'They arrive at the beginning of barley harvest.', miles: 30, at: 2 }
    ]
  },
  {
    id: 'mary-joseph-nazareth-bethlehem',
    title: 'Mary and Joseph to Bethlehem',
    subtitle: 'Nazareth to Bethlehem before Jesus is born',
    certainty: 'Approximate route',
    refs: [
      { book: 'LUK', chFrom: 2, chTo: 2 }
    ],
    distance: 90,
    mode: 'Walking / family travel',
    days: '5-8 travel days',
    modern: 'Northern Israel to the Bethlehem area',
    note: 'Luke names only the start and the end; the road between Nazareth and Bethlehem is not recorded.',
    sources: [
      'Luke 2 names Nazareth and Bethlehem but not the road taken; travelers commonly chose either the central ridge route through Samaria or the longer but flatter Jordan Valley route to avoid Samaritan territory.',
      'Bethlehem is singled out because it is the ancestral town of David’s line (Luke 2:4; Micah 5:2), not because of a preserved itinerary.',
      'Distance and timing assume an ordinary family walking pace; the Gospel gives no travel duration.'
    ],
    points: [
      { ancient: 'Nazareth', modern: 'Nazareth, Israel', x: 85, y: 15, lat: 32.7, lon: 35.3 },
      { ancient: 'Bethlehem', modern: 'Bethlehem, West Bank', x: 15, y: 85, lat: 31.7, lon: 35.2 }
    ],
    steps: [
      { label: 'Nazareth departure', ref: 'Luke 2:1-4', copy: 'Joseph goes up from Galilee to Judea because of the census.', miles: 70, at: 0 },
      { label: 'Toward David\'s city', ref: 'Luke 2:4', copy: 'Bethlehem matters because Joseph belongs to David\'s house and lineage.', miles: 15, at: 1 },
      { label: 'Birth in Bethlehem', ref: 'Luke 2:6-7', copy: 'The travel setting frames the birth narrative.', miles: 5, at: 1 }
    ],
    alternates: [
      { label: 'Jordan Valley route', reason: 'A longer but flatter path down the Jordan Valley and up from Jericho, avoiding Samaria. Luke does not name the road taken, so both this and the hill-country route are possible.', points: [{ ancient: 'Nazareth', modern: 'Nazareth, Israel', x: 43, y: 24, lat: 32.7, lon: 35.3 }, { ancient: 'Beth Shean', modern: 'Beit She’an, Jordan Valley', x: 58, y: 33, lat: 32.5, lon: 35.5 }, { ancient: 'Jericho', modern: 'Jericho', x: 52, y: 60, lat: 31.87, lon: 35.44 }, { ancient: 'Jerusalem', modern: 'Jerusalem', x: 39, y: 62, lat: 31.78, lon: 35.23 }, { ancient: 'Bethlehem', modern: 'Bethlehem, West Bank', x: 37, y: 68, lat: 31.7, lon: 35.2 }] }
    ]
  },
  {
    id: 'jesus-galilee-to-jerusalem',
    title: 'Jesus Goes Up to Jerusalem',
    subtitle: 'From Galilee toward Jerusalem',
    certainty: 'Representative route',
    refs: [
      { book: 'LUK', chFrom: 9, chTo: 19 },
      { book: 'MAT', chFrom: 19, chTo: 21 },
      { book: 'MRK', chFrom: 10, chTo: 11 }
    ],
    distance: 95,
    mode: 'Walking',
    days: '5-8 travel days plus ministry stops',
    modern: 'Northern Israel through the Jordan/Judea region to Jerusalem',
    note: 'The Gospels arrange the travel material theologically as well as geographically. This route is a reading aid, not a full itinerary.',
    sources: [
      'Luke’s "travel narrative" (Luke 9:51–19:27) is arranged as much around teaching themes as around geography, so it is not a strict step-by-step map.',
      'Jericho and Bethany/Bethphage are firmly located; the climb from Jericho (about 850 ft below sea level) to Jerusalem (about 2,500 ft) is a real and steep ascent of roughly 3,300 ft.',
      'Pilgrims heading to Jerusalem feasts often used the Jordan Valley road, which the Jericho stop reflects.'
    ],
    points: [
      { ancient: 'Galilee', modern: 'Galilee, northern Israel', x: 85, y: 15, lat: 32.8, lon: 35.55 },
      { ancient: 'Beyond the Jordan', modern: 'Jordan Valley', x: 85, y: 56, lat: 32.2, lon: 35.55 },
      { ancient: 'Jericho', modern: 'Jericho', x: 61, y: 78, lat: 31.87, lon: 35.44 },
      { ancient: 'Bethany', modern: 'al-Eizariya', x: 22, y: 85, lat: 31.77, lon: 35.26 },
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 15, y: 84, lat: 31.78, lon: 35.23 }
    ],
    steps: [
      { label: 'Face set toward Jerusalem', ref: 'Luke 9:51', copy: 'As the time of his being taken up draws near, Jesus resolutely sets out for Jerusalem.', at: 0 },
      { label: 'Beyond the Jordan', ref: 'Mark 10:1', copy: 'He goes into the region of Judea beyond the Jordan, and crowds gather to him again.', miles: 70, at: 1 },
      { label: 'Jericho', ref: 'Luke 18:35-19:10', copy: 'At Jericho he gives sight to a blind man and stays at the house of Zacchaeus.', miles: 25, at: 2 },
      { label: 'Arrival near Bethany', ref: 'Mark 11:1', copy: 'Climbing from Jericho, they come near Bethphage and Bethany at the Mount of Olives.', miles: 15, at: 3 },
      { label: 'Into Jerusalem', ref: 'Mark 11:7-11', copy: 'Riding a colt as crowds spread cloaks and branches, he enters Jerusalem and goes into the temple.', miles: 2, at: 4 }
    ],
    alternates: [
      { label: 'Direct through Samaria', reason: 'The shorter ridge road runs straight through Samaria (John 4:4). Many Galilean pilgrims instead took the Jordan Valley route shown as the main line to avoid Samaritan territory.', points: [{ ancient: 'Galilee', modern: 'Galilee, northern Israel', x: 45, y: 22, lat: 32.8, lon: 35.55 }, { ancient: 'Samaria', modern: 'near Nablus, West Bank', x: 40, y: 48, lat: 32.21, lon: 35.28 }, { ancient: 'Bethel hills', modern: 'central highlands', x: 38, y: 61, lat: 31.93, lon: 35.22 }, { ancient: 'Jerusalem', modern: 'Jerusalem', x: 38, y: 68, lat: 31.78, lon: 35.23 }] }
    ]
  },
  {
    id: 'paul-first-journey',
    title: 'Paul\'s First Missionary Journey',
    subtitle: 'Antioch to Cyprus and southern Galatia',
    certainty: 'Mostly known cities, simplified route',
    refs: [
      { book: 'ACT', chFrom: 13, chTo: 14 }
    ],
    distance: 1300,
    mode: 'Walking + sailing',
    days: 'Several months including ministry stays',
    modern: 'Syria/Turkey, Cyprus, and southern Turkey',
    note: 'Every city Acts 13-14 names is shown, including the return through the same churches. Roads and sea lanes between them are simplified.',
    sources: [
      'Acts 13–14 names the cities directly, and most are archaeologically located (Pisidian Antioch at Yalvaç, Lystra and Derbe confirmed by inscriptions).',
      'The crossing from Seleucia to Salamis and the sail to Perga follow normal first-century shipping lanes; exact vessels and stop lengths are not recorded.',
      'The return leg retraces the outbound cities (Acts 14:21–26) rather than taking a new road, so the southern Galatia loop is doubled in the distance estimate.'
    ],
    points: [
      { ancient: 'Antioch', modern: 'Antakya, Turkey', x: 85, y: 57, lat: 36.2, lon: 36.16 },
      { ancient: 'Seleucia', modern: 'Samandağ, Turkey', x: 82, y: 58, lat: 36.12, lon: 35.93 },
      { ancient: 'Salamis', modern: 'eastern Cyprus', x: 56, y: 77, lat: 35.18, lon: 33.9 },
      { ancient: 'Paphos', modern: 'Kato Paphos, Cyprus', x: 37, y: 85, lat: 34.76, lon: 32.42 },
      { ancient: 'Perga', modern: 'near Antalya, Turkey', x: 17, y: 42, lat: 36.96, lon: 30.85 },
      { ancient: 'Pisidian Antioch', modern: 'Yalvaç, Turkey', x: 21, y: 15, lat: 38.31, lon: 31.19 },
      { ancient: 'Iconium', modern: 'Konya, Turkey', x: 38, y: 24, lat: 37.87, lon: 32.49 },
      { ancient: 'Lystra', modern: 'Hatunsaray, Turkey', x: 37, y: 29, lat: 37.58, lon: 32.45 },
      { ancient: 'Derbe', modern: 'Kerti Hüyük, Turkey', x: 48, y: 34, lat: 37.35, lon: 33.27 },
      { ancient: 'Attalia', modern: 'Antalya, Turkey', x: 15, y: 43, lat: 36.88, lon: 30.7 }
    ],
    steps: [
      { label: 'Sent off from Antioch', ref: 'Acts 13:1-3', copy: 'After fasting and prayer, the church sends off Barnabas and Saul, as the Holy Spirit directed.', at: 0 },
      { label: 'Down to the coast', ref: 'Acts 13:4', copy: 'They go down to Seleucia to sail for Cyprus.', miles: 16, at: 1 },
      { label: 'Salamis', ref: 'Acts 13:5', copy: 'They proclaim the word of God in the Jewish synagogues, with John as their helper.', miles: 125, at: 2, by: 'sea' },
      { label: 'Paphos', ref: 'Acts 13:6-12', copy: 'Across the island, the sorcerer Elymas is struck blind and the proconsul Sergius Paulus believes.', miles: 90, at: 3 },
      { label: 'Perga', ref: 'Acts 13:13', copy: 'They sail to Perga in Pamphylia, where John leaves them and returns to Jerusalem.', miles: 170, at: 4, by: 'sea' },
      { label: 'Pisidian Antioch', ref: 'Acts 13:14-52', copy: 'Paul preaches in the synagogue; many Gentiles believe, and opposition drives them out of the region.', miles: 100, at: 5 },
      { label: 'Iconium', ref: 'Acts 14:1-6', copy: 'A great number believe, but when a plot to stone them forms, they flee.', miles: 85, at: 6 },
      { label: 'Lystra', ref: 'Acts 14:8-20', copy: 'Paul heals a man who had never walked. The crowd calls them gods, then Paul is stoned and left for dead.', miles: 20, at: 7 },
      { label: 'Derbe', ref: 'Acts 14:20-21', copy: 'They preach the gospel in Derbe and make many disciples.', miles: 55, at: 8 },
      { label: 'Back to Lystra', ref: 'Acts 14:21-22', copy: 'They turn back to strengthen the disciples and urge them to remain in the faith.', miles: 55, at: 7 },
      { label: 'Back through Iconium', ref: 'Acts 14:21-22', copy: 'They encourage the believers in Iconium again.', miles: 20, at: 6 },
      { label: 'Elders for the churches', ref: 'Acts 14:21-23', copy: 'Back in Pisidian Antioch, they appoint elders in each church with prayer and fasting.', miles: 85, at: 5 },
      { label: 'Preaching in Perga', ref: 'Acts 14:24-25', copy: 'They pass through Pisidia and Pamphylia and speak the word in Perga.', miles: 100, at: 4 },
      { label: 'Attalia', ref: 'Acts 14:25', copy: 'They go down to the port of Attalia.', miles: 10, at: 9 },
      { label: 'Home to Antioch', ref: 'Acts 14:26-28', copy: 'They sail back to Antioch and tell the church how God opened the door of faith to the Gentiles.', miles: 330, at: 0, by: 'sea' }
    ]
  },
  {
    id: 'paul-voyage-to-rome',
    title: 'Paul\'s Voyage to Rome',
    subtitle: 'From Caesarea toward Rome through storm and shipwreck',
    certainty: 'Known ports, weather route simplified',
    refs: [
      { book: 'ACT', chFrom: 27, chTo: 28 }
    ],
    distance: 2050,
    mode: 'Sea voyage + walking',
    days: 'Several months with delays',
    modern: 'Israel, Turkey, Greece/Crete, Malta, Italy',
    note: 'Every port Acts 27-28 names is shown. The storm drift to Malta is drawn as a single line; ancient sailing depended on season and wind.',
    sources: [
      'Acts 27–28 is unusually detailed for an ancient voyage and names real ports (Sidon, Myra, Fair Havens, Malta, Puteoli, Rome).',
      'The fourteen-day storm drift (Acts 27:27) is famously analyzed in James Smith’s "The Voyage and Shipwreck of St Paul," which models the wind and distance toward Malta.',
      'St Paul’s Bay in northern Malta is the traditional landing site, though the exact wreck point is debated; the drift line here is schematic.'
    ],
    points: [
      { ancient: 'Caesarea', modern: 'Caesarea, Israel', x: 84, y: 85, lat: 32.5, lon: 34.89 },
      { ancient: 'Sidon', modern: 'Sidon, Lebanon', x: 85, y: 77, lat: 33.56, lon: 35.37 },
      { ancient: 'Myra', modern: 'Demre, Turkey', x: 69, y: 57, lat: 36.25, lon: 29.98 },
      { ancient: 'Cnidus', modern: 'Datça, Turkey', x: 61, y: 54, lat: 36.69, lon: 27.37 },
      { ancient: 'Fair Havens', modern: 'south coast of Crete', x: 53, y: 67, lat: 34.9, lon: 24.8 },
      { ancient: 'Malta', modern: 'Malta', x: 21, y: 60, lat: 35.9, lon: 14.4 },
      { ancient: 'Syracuse', modern: 'Siracusa, Italy', x: 24, y: 51, lat: 37.07, lon: 15.29 },
      { ancient: 'Rhegium', modern: 'Reggio Calabria, Italy', x: 25, y: 43, lat: 38.11, lon: 15.65 },
      { ancient: 'Puteoli', modern: 'Pozzuoli, Italy', x: 20, y: 23, lat: 40.82, lon: 14.12 },
      { ancient: 'Rome', modern: 'Rome, Italy', x: 15, y: 15, lat: 41.9, lon: 12.5 }
    ],
    steps: [
      { label: 'Setting sail', ref: 'Acts 27:1-2', copy: 'Paul, a prisoner in the care of the centurion Julius, boards a ship from Adramyttium.', at: 0 },
      { label: 'Sidon', ref: 'Acts 27:3', copy: 'Julius kindly lets Paul visit his friends.', miles: 70, at: 1, by: 'sea' },
      { label: 'Myra', ref: 'Acts 27:4-6', copy: 'Sailing in the shelter of Cyprus, they reach Myra and change to a ship from Alexandria bound for Italy.', miles: 450, at: 2, by: 'sea' },
      { label: 'Cnidus', ref: 'Acts 27:7', copy: 'They make slow headway against the wind.', miles: 140, at: 3, by: 'sea' },
      { label: 'Fair Havens', ref: 'Acts 27:8-12', copy: 'Sailing under Crete, Paul warns that the voyage will end in disaster, but the centurion follows the pilot and the owner instead.', miles: 200, at: 4, by: 'sea' },
      { label: 'Storm and shipwreck', ref: 'Acts 27:13-44', copy: 'A northeaster drives the ship for fourteen days until it runs aground, and all 276 people reach land safely.', miles: 600, at: 5, by: 'sea' },
      { label: 'Malta', ref: 'Acts 28:1-10', copy: 'A viper bites Paul without harm, and he heals the father of Publius and many others on the island.', at: 5 },
      { label: 'Syracuse', ref: 'Acts 28:11-12', copy: 'After three months they sail on an Alexandrian ship with the Twin Brothers as its figurehead.', miles: 90, at: 6, by: 'sea' },
      { label: 'Rhegium', ref: 'Acts 28:13', copy: 'They sail on to Rhegium.', miles: 80, at: 7, by: 'sea' },
      { label: 'Puteoli', ref: 'Acts 28:13-14', copy: 'They find brothers there and stay with them seven days.', miles: 200, at: 8, by: 'sea' },
      { label: 'Rome', ref: 'Acts 28:14-31', copy: 'Believers come out as far as the Forum of Appius and Three Taverns to meet him. In Rome he lives under guard and boldly proclaims the kingdom of God.', miles: 140, at: 9 }
    ]
  },
  {
    id: 'exile-return',
    title: 'Return from Exile',
    subtitle: 'Babylon back to Jerusalem',
    certainty: 'Approximate imperial route',
    refs: [
      { book: 'EZR', chFrom: 1, chTo: 8 },
      { book: 'NEH', chFrom: 1, chTo: 2 }
    ],
    distance: 900,
    mode: 'Caravan pace',
    days: 'About 4 months in Ezra 7:8-9',
    modern: 'Iraq through Syria/Jordan/Israel region',
    note: 'Ezra names the start (Babylon, by the Ahava canal) and the end; the caravan road between is not recorded. Nehemiah\'s later journey from Susa is its own journey.',
    sources: [
      'Ezra 7:8–9 gives a roughly four-month travel window (first month to fifth month), which fits the long arc up the Euphrates rather than a direct desert crossing.',
      'Babylon is securely located near Hillah, Iraq; the intermediate "Euphrates corridor" and Damascus-region waypoints stand for the watered trade route, not named stops.',
      'Nehemiah’s separate journey (Nehemiah 2) came years later under Artaxerxes; it is shown only to mark the second return wave.'
    ],
    points: [
      { ancient: 'Babylon', modern: 'near Hillah, Iraq', x: 85, y: 15, lat: 32.54, lon: 44.42 },
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 15, y: 85, lat: 31.78, lon: 35.23 }
    ],
    steps: [
      { label: 'The decree', ref: 'Ezra 1:1-4', copy: 'Cyrus king of Persia lets the exiles go home to rebuild the house of the Lord in Jerusalem.', at: 0 },
      { label: 'Ezra sets out', ref: 'Ezra 7:8-9; 8:15-23', copy: 'Ezra gathers the returning families by the Ahava canal, and they fast and pray for a safe journey.', at: 0 },
      { label: 'Arrival at Jerusalem', ref: 'Ezra 7:9; 8:31-32', copy: 'About four months later, the gracious hand of God on them, they arrive and rest three days.', miles: 900, at: 1 }
    ]
  },
  {
    id: 'jacob-canaan-haran',
    title: 'Jacob\'s Journey to Haran and Back',
    subtitle: 'Beersheba to Haran, then home to Shechem',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 28, chTo: 35 }
    ],
    distance: 900,
    mode: 'Walking + flocks',
    days: 'Weeks each way; 20 years in Haran',
    modern: 'The Negev and central hills up to Haran in southeast Turkey',
    note: 'Bethel, Shechem, and Haran are known; Peniel and the exact fords across the Jordan and Jabbok are approximate.',
    sources: [
      'Haran and Shechem are firmly located; Bethel is generally placed at Beitin in the central highlands.',
      'Peniel/Penuel lay along the Jabbok River east of the Jordan (Genesis 32:22-31), but its precise site is uncertain.',
      'Both the outbound and return routes follow the watered Fertile Crescent arc rather than a direct desert line.'
    ],
    points: [
      { ancient: 'Beersheba', modern: 'Beersheba, Israel', x: 15, y: 85, lat: 31.25, lon: 34.79 },
      { ancient: 'Bethel', modern: 'Beitin, West Bank', x: 22, y: 77, lat: 31.93, lon: 35.22 },
      { ancient: 'Haran', modern: 'near Sanliurfa, Turkey', x: 85, y: 15, lat: 36.87, lon: 39.03 },
      { ancient: 'Peniel', modern: 'Tulul edh-Dhahab, on the Jabbok (likely)', x: 30, y: 73, lat: 32.18, lon: 35.68 },
      { ancient: 'Shechem', modern: 'near Nablus, West Bank', x: 24, y: 72, lat: 32.21, lon: 35.28 }
    ],
    steps: [
      { label: 'Fleeing toward Haran', ref: 'Genesis 28:10', copy: 'Jacob leaves Beersheba for Laban\'s home in Haran.', at: 0 },
      { label: 'The dream at Bethel', ref: 'Genesis 28:11-19', copy: 'He dreams of a stairway reaching to heaven, and God renews the promise to him.', miles: 60, at: 1 },
      { label: 'Twenty years with Laban', ref: 'Genesis 29-31', copy: 'He marries Leah and Rachel and grows wealthy in Haran.', miles: 450, at: 2 },
      { label: 'Wrestling at Peniel', ref: 'Genesis 32:22-31', copy: 'By the Jabbok he wrestles until daybreak and is renamed Israel.', miles: 400, at: 3 },
      { label: 'Safe arrival at Shechem', ref: 'Genesis 33:18-20', copy: 'He arrives safely at Shechem in Canaan and sets up an altar there.', miles: 25, at: 4 }
    ]
  },
  {
    id: 'joseph-family-egypt',
    title: 'Jacob\'s Family Moves to Egypt',
    subtitle: 'Hebron through the Negev down to Goshen',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 46, chTo: 47 }
    ],
    distance: 270,
    mode: 'Pharaoh’s wagons + flocks',
    days: '1-2 weeks for the whole household',
    modern: 'Hebron and the Negev down to Egypt’s eastern Delta',
    note: 'Goshen is placed in the eastern Nile Delta near Rameses, the best-supported location; the exact district boundaries are uncertain.',
    sources: [
      'Jacob stops at Beersheba to worship before leaving the land (Genesis 46:1), fixing the first leg in the northern Negev.',
      'Goshen is generally located in the eastern Delta around Qantir/Rameses, prime grazing land near the Wadi Tumilat, though its extent is debated.',
      'Pharaoh’s wagons (Genesis 45:21) imply a cart-worthy road, i.e. the coastal "Way to Shur" rather than open desert.'
    ],
    points: [
      { ancient: 'Hebron', modern: 'Hebron, West Bank', x: 85, y: 50, lat: 31.53, lon: 35.1 },
      { ancient: 'Beersheba', modern: 'Beersheba, Israel', x: 78, y: 62, lat: 31.25, lon: 34.79 },
      { ancient: 'Goshen', modern: 'eastern Nile Delta, Egypt', x: 15, y: 80, lat: 30.8, lon: 31.85 }
    ],
    steps: [
      { label: 'Worship at Beersheba', ref: 'Genesis 46:1-4', copy: 'God reassures Jacob on the edge of the land.', miles: 25, at: 1 },
      { label: 'The household goes down', ref: 'Genesis 46:5-7', copy: 'The whole family travels in Pharaoh’s wagons.', miles: 200, at: 2 },
      { label: 'Settling in Goshen', ref: 'Genesis 46:28-47:6', copy: 'Joseph meets them and they settle in the best land.', miles: 20, at: 2 }
    ]
  },
  {
    id: 'conquest-jericho-gibeon',
    title: 'Into the Promised Land',
    subtitle: 'Crossing the Jordan to Jericho, Ai, and Gibeon',
    certainty: 'Approximate; some sites debated',
    refs: [
      { book: 'JOS', chFrom: 3, chTo: 10 }
    ],
    distance: 45,
    mode: 'Israel’s army + camp',
    days: 'A campaign of days, not one march',
    modern: 'Jordan Valley up into the West Bank hill country',
    note: 'Gilgal and Ai are debated; Jericho and Gibeon are well located. The line shows the early campaign’s movement, not every skirmish.',
    sources: [
      'Gilgal’s exact spot near Jericho is uncertain, but it served as Israel’s base camp east of the city (Joshua 4:19).',
      'Ai’s identification is debated: et-Tell is traditional, while some argue for nearby Khirbet el-Maqatir.',
      'Gibeon is securely identified with el-Jib, where jar handles inscribed "Gibeon" were excavated.'
    ],
    points: [
      { ancient: 'Shittim', modern: 'Plains of Moab, Jordan', x: 85, y: 60, lat: 31.83, lon: 35.62 },
      { ancient: 'Gilgal', modern: 'near Jericho', x: 66, y: 58, lat: 31.87, lon: 35.5 },
      { ancient: 'Jericho', modern: 'Jericho', x: 58, y: 56, lat: 31.87, lon: 35.44 },
      { ancient: 'Ai', modern: 'et-Tell area, West Bank', x: 30, y: 40, lat: 31.92, lon: 35.26 },
      { ancient: 'Gibeon', modern: 'el-Jib, West Bank', x: 15, y: 45, lat: 31.85, lon: 35.18 }
    ],
    steps: [
      { label: 'Crossing the Jordan', ref: 'Joshua 3:14-17', copy: 'The river is cut off upstream and Israel crosses on dry ground.', miles: 6, at: 1 },
      { label: 'Camp at Gilgal', ref: 'Joshua 4:19-24', copy: 'Twelve stones from the riverbed are set up as a memorial.', at: 1 },
      { label: 'Jericho falls', ref: 'Joshua 6:15-20', copy: 'On the seventh day they march around seven times, shout, and the wall collapses.', miles: 4, at: 2 },
      { label: 'Ai taken on the second try', ref: 'Joshua 7-8', copy: 'Defeat because of hidden sin, then victory in the hills.', miles: 12, at: 3 },
      { label: 'The Gibeonites\' treaty', ref: 'Joshua 9:3-15', copy: 'The Gibeonites come to the camp at Gilgal pretending to be from far away, and Israel makes a treaty with them.', miles: 14, at: 1 },
      { label: 'Defending Gibeon', ref: 'Joshua 10:6-14', copy: 'Joshua marches all night from Gilgal to rescue Gibeon, and the sun stands still.', miles: 20, at: 4 }
    ]
  },
  {
    id: 'david-flight-saul',
    title: 'David\'s Flight from Saul',
    subtitle: 'On the run through Judah and the wilderness',
    certainty: 'Representative route',
    refs: [
      { book: '1SA', chFrom: 19, chTo: 24 }
    ],
    distance: 120,
    mode: 'Fugitive, often by night',
    days: 'Months on the run',
    modern: 'Judean hills, the Philistine plain, and the Dead Sea cliffs',
    note: 'David’s movements cover many caves and camps; this shows a representative arc of his flight, not every stop.',
    sources: [
      'Gath, Adullam, and En Gedi are located with reasonable confidence; the cave and stronghold sites are approximate.',
      'Nob, the priestly town near Jerusalem (1 Samuel 21-22), has no certain modern identification.',
      'En Gedi’s springs and cliffs above the Dead Sea (1 Samuel 24) match the "Crags of the Wild Goats" setting well.'
    ],
    points: [
      { ancient: 'Gibeah', modern: 'near Jerusalem', x: 64, y: 15, lat: 31.82, lon: 35.23 },
      { ancient: 'Nob', modern: 'near Jerusalem', x: 65, y: 21, lat: 31.79, lon: 35.24 },
      { ancient: 'Gath', modern: 'Tell es-Safi, Israel', x: 15, y: 38, lat: 31.7, lon: 34.85 },
      { ancient: 'Adullam', modern: 'Judean foothills', x: 32, y: 48, lat: 31.65, lon: 34.98 },
      { ancient: 'En Gedi', modern: 'En Gedi, Dead Sea', x: 85, y: 85, lat: 31.46, lon: 35.39 }
    ],
    steps: [
      { label: 'Escaping Saul’s court', ref: '1 Samuel 19:11-18', copy: 'Michal lowers David through a window to flee Gibeah.', miles: 3, at: 0 },
      { label: 'Bread at Nob', ref: '1 Samuel 21:1-9', copy: 'The priest gives David the consecrated bread and Goliath’s sword.', miles: 5, at: 1 },
      { label: 'Among the Philistines', ref: '1 Samuel 21:10-15', copy: 'He feigns madness before the king of Gath.', miles: 25, at: 2 },
      { label: 'The cave of Adullam', ref: '1 Samuel 22:1-2', copy: 'Outcasts gather to him and he forms a band.', miles: 12, at: 3 },
      { label: 'Sparing Saul at En Gedi', ref: '1 Samuel 24:1-7', copy: 'David cuts Saul’s robe but refuses to kill him.', miles: 35, at: 4 }
    ]
  },
  {
    id: 'elijah-cherith-horeb',
    title: 'Elijah\'s Journey to Horeb',
    subtitle: 'From Cherith and Carmel to the mountain of God',
    certainty: 'Approximate route; some sites uncertain',
    refs: [
      { book: '1KI', chFrom: 17, chTo: 19 }
    ],
    distance: 350,
    mode: 'On foot, sometimes in haste',
    days: 'Spread across the drought; 40 days to Horeb',
    modern: 'Northern Israel and Lebanon down to the Sinai',
    note: 'The Brook Cherith and Elijah’s exact paths are not firmly located; Zarephath, Carmel, Beersheba, and Horeb anchor the route.',
    sources: [
      'The Brook Cherith is placed east of the Jordan (1 Kings 17:3,5) but has no certain modern identification.',
      'Zarephath lay between Tyre and Sidon on the Phoenician coast (1 Kings 17:9), deep in Baal’s heartland.',
      'The "forty days and forty nights" to Horeb (1 Kings 19:8) echoes Moses and is theological, not a measured travel log.'
    ],
    points: [
      { ancient: 'Brook Cherith', modern: 'east of the Jordan (site debated)', x: 85, y: 36, lat: 32, lon: 35.62 },
      { ancient: 'Zarephath', modern: 'near Sidon, Lebanon', x: 71, y: 15, lat: 33.45, lon: 35.3 },
      { ancient: 'Mount Carmel', modern: 'Mount Carmel, Israel', x: 61, y: 25, lat: 32.73, lon: 35.05 },
      { ancient: 'Beersheba', modern: 'Beersheba, Israel', x: 50, y: 46, lat: 31.25, lon: 34.79 },
      { ancient: 'Mount Horeb', modern: 'traditionally Jebel Musa (site debated)', x: 15, y: 85, lat: 28.54, lon: 33.97 }
    ],
    steps: [
      { label: 'Hidden by the brook', ref: '1 Kings 17:2-6', copy: 'Ravens feed Elijah during the drought at Cherith.', miles: 0, at: 0 },
      { label: 'Sent to Zarephath', ref: '1 Kings 17:8-9', copy: 'A widow in Sidon’s region sustains him.', miles: 90, at: 1 },
      { label: 'Showdown on Carmel', ref: '1 Kings 18:19-39', copy: 'Fire falls from heaven and the drought breaks.', miles: 60, at: 2 },
      { label: 'Fleeing to Beersheba', ref: '1 Kings 19:3', copy: 'Jezebel’s threat sends him running south.', miles: 95, at: 3 },
      { label: 'Forty days to Horeb', ref: '1 Kings 19:8-12', copy: 'He meets God in a gentle whisper.', miles: 170, at: 4 }
    ]
  },
  {
    id: 'jesus-galilee-ministry',
    title: 'Jesus\' Ministry Around Galilee',
    subtitle: 'Capernaum and the towns ringing the lake',
    certainty: 'Representative ministry area',
    refs: [
      { book: 'MRK', chFrom: 1, chTo: 6 },
      { book: 'MAT', chFrom: 4, chTo: 9 }
    ],
    distance: 40,
    mode: 'Walking + boat across the lake',
    days: 'Repeated circuits over many months',
    modern: 'The Sea of Galilee region, northern Israel',
    note: 'Jesus circled the lake many times; this shows representative towns, not a single trip.',
    sources: [
      'Capernaum became Jesus’ base (Matthew 4:13); its synagogue and a house traditionally linked to Peter have been excavated.',
      'Bethsaida, Magdala, and Chorazin ring the lake within a few miles, so circuits were short and frequent.',
      'The region of the Gerasenes/Gadarenes on the east shore is debated; Kursi is a leading candidate.'
    ],
    points: [
      { ancient: 'Nazareth', modern: 'Nazareth, Israel', x: 15, y: 85, lat: 32.7, lon: 35.3 },
      { ancient: 'Cana', modern: 'Kafr Kanna area (site debated)', x: 23, y: 68, lat: 32.75, lon: 35.34 },
      { ancient: 'Capernaum', modern: 'Kfar Nahum, north shore', x: 69, y: 25, lat: 32.88, lon: 35.57 },
      { ancient: 'Bethsaida', modern: 'northeast shore (site debated)', x: 81, y: 15, lat: 32.91, lon: 35.63 },
      { ancient: 'Region of the Gerasenes', modern: 'east shore (Kursi is one proposal)', x: 85, y: 42, lat: 32.83, lon: 35.65 }
    ],
    steps: [
      { label: 'Rejected at Nazareth', ref: 'Luke 4:16-30', copy: 'In his hometown synagogue the crowd turns on him and tries to throw him off a cliff.', at: 0 },
      { label: 'Water into wine', ref: 'John 2:1-11', copy: 'At a wedding in Cana, Jesus turns water into wine, the first of his signs.', miles: 4, at: 1 },
      { label: 'Base at Capernaum', ref: 'Matthew 4:13-17', copy: 'He makes his home by the lake and begins to preach: repent, for the kingdom of heaven is near.', miles: 16, at: 2 },
      { label: 'Calling the fishermen', ref: 'Mark 1:16-20', copy: 'Simon, Andrew, James and John leave their nets to follow him.', at: 2 },
      { label: 'Crossing to the other side', ref: 'Mark 4:35-5:20', copy: 'He stills a storm on the lake and frees a man possessed by many demons.', miles: 8, at: 4, by: 'sea' },
      { label: 'Feeding the five thousand', ref: 'Luke 9:10-17', copy: 'Near Bethsaida, five loaves and two fish feed a great crowd, with twelve baskets left over.', miles: 6, at: 3 }
    ]
  },
  {
    id: 'paul-second-journey',
    title: 'Paul\'s Second Missionary Journey',
    subtitle: 'Antioch and Galatia across to Greece',
    certainty: 'Known cities, route simplified',
    refs: [
      { book: 'ACT', chFrom: 15, chTo: 18 }
    ],
    distance: 2900,
    mode: 'Walking + sailing',
    days: 'About 2-3 years, including 18 months in Corinth',
    modern: 'Turkey, then northern and southern Greece',
    note: 'Every city Acts 15:36-18:22 names on the way is shown, from Antioch to Corinth and back by sea. Roads between them are simplified.',
    sources: [
      'Philippi, Thessalonica, Berea, Athens, and Corinth are securely identified; the Bema at Corinth where Paul stood before Gallio survives.',
      'The Gallio inscription from Delphi independently dates Paul’s Corinth stay to about AD 51-52.',
      'Acts 16:8-11 marks Troas as the turning point where the gospel crosses from Asia into Europe.'
    ],
    points: [
      { ancient: 'Antioch', modern: 'Antakya, Turkey', x: 85, y: 55, lat: 36.2, lon: 36.16 },
      { ancient: 'Derbe', modern: 'Kerti Hüyük, Turkey', x: 71, y: 45, lat: 37.35, lon: 33.27 },
      { ancient: 'Lystra', modern: 'Hatunsaray, Turkey', x: 66, y: 43, lat: 37.58, lon: 32.45 },
      { ancient: 'Troas', modern: 'Dalyan, Turkey', x: 35, y: 25, lat: 39.75, lon: 26.16 },
      { ancient: 'Samothrace', modern: 'Samothraki, Greece', x: 32, y: 19, lat: 40.48, lon: 25.53 },
      { ancient: 'Neapolis', modern: 'Kavala, Greece', x: 26, y: 16, lat: 40.94, lon: 24.41 },
      { ancient: 'Philippi', modern: 'Philippi, Greece', x: 25, y: 15, lat: 41.01, lon: 24.29 },
      { ancient: 'Thessalonica', modern: 'Thessaloniki, Greece', x: 19, y: 18, lat: 40.64, lon: 22.94 },
      { ancient: 'Berea', modern: 'Veria, Greece', x: 15, y: 19, lat: 40.52, lon: 22.2 },
      { ancient: 'Athens', modern: 'Athens, Greece', x: 23, y: 40, lat: 37.98, lon: 23.73 },
      { ancient: 'Corinth', modern: 'Ancient Corinth, Greece', x: 18, y: 40, lat: 37.91, lon: 22.88 },
      { ancient: 'Cenchreae', modern: 'Kechries, Greece', x: 19, y: 41, lat: 37.88, lon: 22.99 },
      { ancient: 'Ephesus', modern: 'Selçuk, Turkey', x: 41, y: 40, lat: 37.94, lon: 27.34 },
      { ancient: 'Caesarea', modern: 'Caesarea, Israel', x: 79, y: 85, lat: 32.5, lon: 34.89 }
    ],
    steps: [
      { label: 'Paul and Silas set out', ref: 'Acts 15:36-41', copy: 'After a sharp disagreement over John Mark, Barnabas sails for Cyprus, and Paul takes Silas through Syria and Cilicia, strengthening the churches.', at: 0 },
      { label: 'Derbe', ref: 'Acts 16:1', copy: 'Paul comes back to Derbe.', miles: 250, at: 1 },
      { label: 'Lystra: Timothy joins', ref: 'Acts 16:1-5', copy: 'A disciple named Timothy joins them, and the churches grow stronger in the faith and larger every day.', miles: 55, at: 2 },
      { label: 'Troas', ref: 'Acts 16:6-10', copy: 'Kept from speaking in Asia and from entering Bithynia, they reach Troas, where Paul sees a vision of a man of Macedonia calling for help.', miles: 470, at: 3 },
      { label: 'Samothrace', ref: 'Acts 16:11', copy: 'They sail straight across to Samothrace.', miles: 70, at: 4, by: 'sea' },
      { label: 'Neapolis', ref: 'Acts 16:11', copy: 'The next day they reach Neapolis, in Europe.', miles: 60, at: 5, by: 'sea' },
      { label: 'Philippi', ref: 'Acts 16:12-40', copy: 'Lydia believes. Paul and Silas are beaten and jailed, sing hymns at midnight, and the jailer and his household are baptized.', miles: 10, at: 6 },
      { label: 'Thessalonica', ref: 'Acts 17:1-9', copy: 'By way of Amphipolis and Apollonia, they reach Thessalonica. Paul reasons from the Scriptures for three Sabbaths; some believe, and a mob sets the city in an uproar.', miles: 95, at: 7 },
      { label: 'Berea', ref: 'Acts 17:10-14', copy: 'The Bereans receive the word eagerly and examine the Scriptures every day.', miles: 45, at: 8 },
      { label: 'Athens', ref: 'Acts 17:15-34', copy: 'Distressed by the city\'s idols, Paul speaks at the Areopagus about the unknown God.', miles: 250, at: 9 },
      { label: 'Corinth', ref: 'Acts 18:1-17', copy: 'He makes tents with Aquila and Priscilla and stays a year and a half, teaching the word of God.', miles: 50, at: 10 },
      { label: 'Cenchreae', ref: 'Acts 18:18', copy: 'Paul has his hair cut because of a vow and sets sail for Syria.', miles: 6, at: 11 },
      { label: 'Ephesus', ref: 'Acts 18:19-21', copy: 'He reasons in the synagogue and promises to come back, if God wills.', miles: 250, at: 12, by: 'sea' },
      { label: 'Caesarea', ref: 'Acts 18:22', copy: 'He lands at Caesarea and goes up to greet the church.', miles: 620, at: 13, by: 'sea' },
      { label: 'Home to Antioch', ref: 'Acts 18:22', copy: 'Then he goes down to Antioch.', miles: 300, at: 0 }
    ]
  },
  {
    id: 'paul-third-journey',
    title: 'Paul\'s Third Missionary Journey',
    subtitle: 'Ephesus, Greece, and the road to Jerusalem',
    certainty: 'Known cities, route simplified',
    refs: [
      { book: 'ACT', chFrom: 19, chTo: 21 }
    ],
    distance: 2900,
    mode: 'Walking + sailing',
    days: 'About 3-4 years, including 3 years in Ephesus',
    modern: 'Turkey and Greece, ending in Israel',
    note: 'Every place Acts 18:23-21:17 names on the way is shown. \'Macedonia\' and \'Greece\' are regions in the text; Greece is placed at Corinth, where Paul most likely stayed.',
    sources: [
      'Ephesus is extensively excavated; its great theater (Acts 19:29) seated around 25,000 and still stands.',
      'Paul’s farewell to the Ephesian elders at Miletus (Acts 20:17-38) and the named coastal stops give this leg a firm itinerary.',
      'The route deliberately heads to Jerusalem despite repeated warnings (Acts 21:10-14), framing it as a path of obedience.'
    ],
    points: [
      { ancient: 'Antioch', modern: 'Antakya, Turkey', x: 85, y: 51, lat: 36.2, lon: 36.16 },
      { ancient: 'Ephesus', modern: 'Selçuk, Turkey', x: 39, y: 38, lat: 37.94, lon: 27.34 },
      { ancient: 'Macedonia', modern: 'northern Greece', x: 18, y: 17, lat: 40.8, lon: 23.5 },
      { ancient: 'Greece (Corinth)', modern: 'southern Greece', x: 15, y: 39, lat: 37.91, lon: 22.88 },
      { ancient: 'Philippi', modern: 'Philippi, Greece', x: 22, y: 15, lat: 41.01, lon: 24.29 },
      { ancient: 'Troas', modern: 'Dalyan, Turkey', x: 32, y: 25, lat: 39.75, lon: 26.16 },
      { ancient: 'Assos', modern: 'Behramkale, Turkey', x: 33, y: 27, lat: 39.49, lon: 26.34 },
      { ancient: 'Mitylene', modern: 'Lesbos, Greece', x: 34, y: 29, lat: 39.11, lon: 26.55 },
      { ancient: 'Miletus', modern: 'western Turkey coast', x: 38, y: 41, lat: 37.53, lon: 27.28 },
      { ancient: 'Patara', modern: 'Gelemiş, Turkey', x: 49, y: 51, lat: 36.27, lon: 29.31 },
      { ancient: 'Tyre', modern: 'Tyre, Lebanon', x: 80, y: 74, lat: 33.27, lon: 35.2 },
      { ancient: 'Ptolemais', modern: 'Acre (Akko), Israel', x: 79, y: 76, lat: 32.92, lon: 35.07 },
      { ancient: 'Caesarea', modern: 'Caesarea, Israel', x: 78, y: 80, lat: 32.5, lon: 34.89 },
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 80, y: 85, lat: 31.78, lon: 35.23 }
    ],
    steps: [
      { label: 'Setting out again', ref: 'Acts 18:23', copy: 'After some time in Antioch, Paul travels through Galatia and Phrygia, strengthening all the disciples.', at: 0 },
      { label: 'Ephesus', ref: 'Acts 19:1-20', copy: 'He teaches daily in the lecture hall of Tyrannus for two years, so that everyone in Asia hears the word of the Lord.', miles: 700, at: 1 },
      { label: 'Riot in the theater', ref: 'Acts 19:23-41', copy: 'Silversmiths who make shrines of Artemis stir the city into a riot.', at: 1 },
      { label: 'Through Macedonia', ref: 'Acts 20:1-2', copy: 'After the uproar, Paul travels through Macedonia, encouraging the believers.', miles: 350, at: 2 },
      { label: 'Three months in Greece', ref: 'Acts 20:2-3', copy: 'A plot against him makes him decide to go back through Macedonia.', miles: 300, at: 3 },
      { label: 'Philippi', ref: 'Acts 20:3-6', copy: 'After the Feast of Unleavened Bread, they sail from Philippi.', miles: 330, at: 4 },
      { label: 'Troas', ref: 'Acts 20:6-12', copy: 'Paul talks until midnight. Eutychus falls from a third-story window and is picked up dead; Paul embraces him, and he is taken home alive.', miles: 150, at: 5, by: 'sea' },
      { label: 'Assos', ref: 'Acts 20:13-14', copy: 'Paul goes on foot while the others sail, and they meet him at Assos.', miles: 30, at: 6 },
      { label: 'Mitylene', ref: 'Acts 20:14', copy: 'They take him on board and come to Mitylene.', miles: 45, at: 7, by: 'sea' },
      { label: 'Farewell at Miletus', ref: 'Acts 20:15-38', copy: 'Past Chios and Samos, he calls the Ephesian elders and says a tearful goodbye.', miles: 170, at: 8, by: 'sea' },
      { label: 'Patara', ref: 'Acts 21:1-2', copy: 'By way of Cos and Rhodes they reach Patara and find a ship crossing to Phoenicia.', miles: 200, at: 9, by: 'sea' },
      { label: 'Tyre', ref: 'Acts 21:3-6', copy: 'Passing Cyprus, they land at Tyre, where the disciples urge Paul not to go up to Jerusalem.', miles: 400, at: 10, by: 'sea' },
      { label: 'Ptolemais', ref: 'Acts 21:7', copy: 'They greet the brothers and stay with them for a day.', miles: 25, at: 11, by: 'sea' },
      { label: 'Caesarea', ref: 'Acts 21:8-14', copy: 'They stay with Philip the evangelist. Agabus binds his own hands and feet with Paul\'s belt as a warning.', miles: 35, at: 12 },
      { label: 'Jerusalem', ref: 'Acts 21:15-17', copy: 'The brothers welcome them warmly.', miles: 65, at: 13 }
    ]
  },
  {
    id: 'abraham-moriah',
    title: 'Abraham and Isaac to Moriah',
    subtitle: 'Beersheba up to the mountain of testing',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 22, chTo: 22 }
    ],
    distance: 50,
    mode: 'Walking with a donkey',
    days: 'A three-day journey (Genesis 22:4)',
    modern: 'Beersheba up to the Jerusalem area',
    note: '2 Chronicles 3:1 places Solomon\'s temple on Mount Moriah, so the mountain is shown at Jerusalem\'s Temple Mount, the traditional site.',
    sources: [
      'Beersheba is securely located in the northern Negev where Abraham settled (Genesis 22:19).',
      '2 Chronicles 3:1 identifies Mount Moriah with the temple mount in Jerusalem, which fixes the destination region.',
      'The "third day" (Genesis 22:4) fits the roughly 45–50 mile walk from Beersheba to the Jerusalem hills.'
    ],
    points: [
      { ancient: 'Beersheba', modern: 'Beersheba, Israel', x: 15, y: 85, lat: 31.25, lon: 34.79 },
      { ancient: 'On the third day', modern: 'Judean hills (spot unknown)', x: 64, y: 26, lat: 31.7, lon: 35.1 },
      { ancient: 'Mount Moriah', modern: 'Temple Mount, Jerusalem (traditional)', x: 85, y: 15, lat: 31.78, lon: 35.235 }
    ],
    steps: [
      { label: 'Setting out from Beersheba', ref: 'Genesis 22:3', copy: 'Abraham rises early, splits the wood, and starts toward the place God showed him.', miles: 20, at: 0 },
      { label: 'The third day', ref: 'Genesis 22:4', copy: 'He lifts his eyes and sees the place far off.', miles: 25, at: 1 },
      { label: 'On the mountain', ref: 'Genesis 22:9-14', copy: 'God provides the ram; the place is named "The Lord will provide."', miles: 5, at: 2 }
    ]
  },
  {
    id: 'rebekah-to-isaac',
    title: 'Rebekah\'s Journey to Isaac',
    subtitle: 'From Haran to the Negev to become Isaac’s wife',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 24, chTo: 24 }
    ],
    distance: 550,
    mode: 'Camel caravan',
    days: 'Weeks of caravan travel',
    modern: 'Southeast Turkey down to Israel’s Negev',
    note: 'The servant\'s road between Aram and the Negev is not recorded.',
    sources: [
      'Abraham’s servant travels to Nahor’s city in Aram-Naharaim (Genesis 24:10), the Haran region.',
      'Isaac was living in the Negev near Beer-lahai-roi when Rebekah arrived (Genesis 24:62).',
      'Camel caravans of the period followed the river-and-trade route, not a straight desert line.'
    ],
    points: [
      { ancient: 'The city of Nahor', modern: 'near Haran, Turkey', x: 85, y: 15, lat: 36.87, lon: 39.03 },
      { ancient: 'Beer-lahai-roi', modern: 'northern Negev (site unknown)', x: 15, y: 85, lat: 30.75, lon: 34.8 }
    ],
    steps: [
      { label: 'The servant reaches Nahor’s city', ref: 'Genesis 24:10-14', copy: 'He stops at the well and prays for a sign.', miles: 0, at: 0 },
      { label: 'Rebekah agrees to go', ref: 'Genesis 24:58', copy: '"I will go," she says, and sets out with the caravan.', miles: 450, at: 0 },
      { label: 'Meeting Isaac in the Negev', ref: 'Genesis 24:62-67', copy: 'Isaac is meditating in the field at evening when the camels arrive.', miles: 100, at: 1 }
    ]
  },
  {
    id: 'joseph-sold-egypt',
    title: 'Joseph Sold into Egypt',
    subtitle: 'From Hebron to Dothan to slavery in Egypt',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 37, chTo: 37 }
    ],
    distance: 300,
    mode: 'On foot, then a slave caravan',
    days: 'About 2 weeks for the caravan',
    modern: 'Hebron north to Dothan, then down to Egypt',
    note: 'Hebron, Shechem, and Dothan are located; the Ishmaelite/Midianite caravan took the trade road to Egypt.',
    sources: [
      'Joseph is sent from the Valley of Hebron and looks for his brothers at Shechem, then Dothan (Genesis 37:14-17).',
      'Dothan sits on the caravan route from Gilead toward Egypt, fitting the traders Joseph was sold to (Genesis 37:25).',
      'The "Way of the Sea" trade road is the natural path the caravan would have followed into Egypt.'
    ],
    points: [
      { ancient: 'Hebron', modern: 'Hebron, West Bank', x: 80.8, y: 49.5, lat: 31.53, lon: 35.1 },
      { ancient: 'Shechem', modern: 'near Nablus, West Bank', x: 84, y: 35.1, lat: 32.21, lon: 35.28 },
      { ancient: 'Dothan', modern: 'Tell Dothan', x: 83.1, y: 30.9, lat: 32.41, lon: 35.23 },
      { ancient: 'Egypt', modern: 'Nile Delta, Egypt', x: 16, y: 69.1, lat: 30.6, lon: 31.5 }
    ],
    steps: [
      { label: 'Sent from Hebron', ref: 'Genesis 37:14', copy: 'Jacob sends Joseph to check on his brothers and the flocks.', miles: 50, at: 1 },
      { label: 'Found at Dothan', ref: 'Genesis 37:17', copy: 'A man tells him the brothers have moved on to Dothan.', miles: 15, at: 2 },
      { label: 'Sold to the traders', ref: 'Genesis 37:28', copy: 'He is sold for twenty pieces of silver to a caravan bound for Egypt.', miles: 0, at: 2 },
      { label: 'Down to Egypt', ref: 'Genesis 37:36', copy: 'The Midianites sell him to Potiphar in Egypt.', miles: 230, at: 3 }
    ]
  },
  {
    id: 'moses-flees-midian',
    title: 'Moses Flees to Midian',
    subtitle: 'From Egypt into the wilderness of Midian',
    certainty: 'Approximate route',
    refs: [
      { book: 'EXO', chFrom: 2, chTo: 2 }
    ],
    distance: 250,
    mode: 'Fleeing on foot',
    days: 'Weeks across the wilderness',
    modern: 'Egypt’s Delta across Sinai toward NW Arabia',
    note: 'Exodus names only Egypt and Midian; Moses\' road between them is not recorded.',
    sources: [
      'Moses flees Pharaoh and settles in the land of Midian (Exodus 2:15).',
      'Midian is usually located in northwest Arabia, which is why the route crosses the Sinai toward the Gulf of Aqaba.',
      'He meets Jethro’s daughters at a well (Exodus 2:16), a typical desert oasis stop.'
    ],
    points: [
      { ancient: 'Egypt', modern: 'eastern Nile Delta', x: 15, y: 15, lat: 30.8, lon: 31.6 },
      { ancient: 'Midian', modern: 'northwest Arabia, by the Gulf of Aqaba', x: 85, y: 85, lat: 28.65, lon: 35.3 }
    ],
    steps: [
      { label: 'Fleeing Pharaoh', ref: 'Exodus 2:11-15', copy: 'After killing an Egyptian, Moses runs from Pharaoh.', at: 0 },
      { label: 'At the well of Midian', ref: 'Exodus 2:15-21', copy: 'He helps the priest\'s daughters at the well and is welcomed into the family.', miles: 250, at: 1 }
    ]
  },
  {
    id: 'twelve-spies',
    title: 'The Twelve Spies',
    subtitle: 'From Kadesh into Canaan and back',
    certainty: 'Approximate route',
    refs: [
      { book: 'NUM', chFrom: 13, chTo: 14 }
    ],
    distance: 250,
    mode: 'Reconnaissance on foot',
    days: 'Forty days (Numbers 13:25)',
    modern: 'Northern Sinai/Negev up into the West Bank hills',
    note: 'Kadesh-Barnea and Hebron are reasonably located; the spies ranged from the Negev to the far north.',
    sources: [
      'The spies go up from the Wilderness of Paran / Kadesh through the Negev to Hebron (Numbers 13:22).',
      'They cut a cluster of grapes at the Valley of Eshcol near Hebron (Numbers 13:23-24).',
      'The forty-day survey (Numbers 13:25) reached as far as Rehob toward Lebo-hamath in the north.'
    ],
    points: [
      { ancient: 'Kadesh-Barnea', modern: 'northern Sinai/Negev', x: 27.2, y: 84, lat: 30.68, lon: 34.42 },
      { ancient: 'The Negev', modern: 'Negev highlands', x: 59.4, y: 59, lat: 31, lon: 34.9 },
      { ancient: 'Hebron', modern: 'Hebron, West Bank', x: 72.8, y: 17.6, lat: 31.53, lon: 35.1 },
      { ancient: 'Valley of Eshcol', modern: 'near Hebron', x: 70.7, y: 16, lat: 31.55, lon: 35.07 }
    ],
    steps: [
      { label: 'Sent from Kadesh', ref: 'Numbers 13:17-20', copy: 'Moses sends one leader from each tribe to scout the land.', miles: 60, at: 1 },
      { label: 'Up to Hebron', ref: 'Numbers 13:22', copy: 'They pass through the Negev and come to Hebron.', miles: 25, at: 2 },
      { label: 'The cluster of Eshcol', ref: 'Numbers 13:23-24', copy: 'They carry back a single cluster of grapes on a pole.', miles: 5, at: 3 },
      { label: 'The bad report', ref: 'Numbers 13:31-33', copy: 'Ten spies spread fear; only Caleb and Joshua trust God.', miles: 90, at: 0 }
    ]
  },
  {
    id: 'ark-philistines',
    title: 'The Ark Among the Philistines',
    subtitle: 'Captured at Ebenezer, returned to Israel',
    certainty: 'Known cities, simplified route',
    refs: [
      { book: '1SA', chFrom: 4, chTo: 6 }
    ],
    distance: 70,
    mode: 'Carried, then a new cart',
    days: 'Seven months in Philistia (1 Samuel 6:1)',
    modern: 'Israel’s coastal plain and the Sorek valley',
    note: 'Ashdod, Gath, and Ekron (the Philistine cities) are archaeologically known; Beth Shemesh received the returning ark.',
    sources: [
      'Israel is defeated at Ebenezer and the ark is captured near Aphek (1 Samuel 4:1-11).',
      'The ark afflicts Ashdod, Gath, and Ekron in turn (1 Samuel 5), all securely identified Philistine cities.',
      'Guided by cows, the cart returns the ark to Beth Shemesh in the Sorek valley (1 Samuel 6:12-14).'
    ],
    points: [
      { ancient: 'Ebenezer and Aphek', modern: 'Rosh HaAyin area (Ebenezer\'s site debated)', x: 74, y: 15, lat: 32.1, lon: 34.93 },
      { ancient: 'Ashdod', modern: 'Ashdod, Israel', x: 15, y: 67, lat: 31.8, lon: 34.65 },
      { ancient: 'Gath', modern: 'Tell es-Safi, Israel', x: 57, y: 85, lat: 31.7, lon: 34.85 },
      { ancient: 'Ekron', modern: 'Tel Miqne, Israel', x: 57, y: 71, lat: 31.78, lon: 34.85 },
      { ancient: 'Beth Shemesh', modern: 'Beit Shemesh, Israel', x: 85, y: 76, lat: 31.75, lon: 34.98 }
    ],
    steps: [
      { label: 'The ark is captured', ref: '1 Samuel 4:10-11', copy: 'Israel is routed and the ark of God is taken.', at: 0 },
      { label: 'Dagon falls in Ashdod', ref: '1 Samuel 5:1-7', copy: 'Twice the idol of Dagon is found fallen face down before the ark.', miles: 25, at: 1 },
      { label: 'Moved to Gath', ref: '1 Samuel 5:8-9', copy: 'They move the ark to Gath, and the Lord\'s hand is against that city too.', miles: 15, at: 2 },
      { label: 'Ekron cries out', ref: '1 Samuel 5:10-12', copy: 'When it reaches Ekron, the people cry out to send it back.', miles: 6, at: 3 },
      { label: 'Returned to Beth Shemesh', ref: '1 Samuel 6:10-14', copy: 'Two cows pull the cart straight back to Israel, lowing as they go.', miles: 10, at: 4 }
    ]
  },
  {
    id: 'ark-to-jerusalem',
    title: 'David Brings the Ark to Jerusalem',
    subtitle: 'From Kiriath-Jearim to the city of David',
    certainty: 'Approximate route',
    refs: [
      { book: '2SA', chFrom: 6, chTo: 6 }
    ],
    distance: 12,
    mode: 'Procession with cart, then carried',
    days: 'Two stages, three months apart',
    modern: 'Judean hills west of Jerusalem',
    note: 'Kiriath-Jearim (Baale-Judah) is located west of Jerusalem; Obed-Edom’s house was a stop along the way.',
    sources: [
      'David gathers the ark from Baale-Judah / Kiriath-Jearim (2 Samuel 6:2).',
      'After Uzzah’s death the ark stays three months at the house of Obed-Edom (2 Samuel 6:10-11).',
      'It is then carried with rejoicing into the City of David (2 Samuel 6:12-15).'
    ],
    points: [
      { ancient: 'Kiriath-Jearim', modern: 'Abu Ghosh area', x: 16, y: 41.1, lat: 31.8, lon: 35.1 },
      { ancient: 'House of Obed-Edom', modern: 'Judean hills', x: 46.2, y: 47, lat: 31.79, lon: 35.16 },
      { ancient: 'City of David', modern: 'Jerusalem', x: 84, y: 58.9, lat: 31.77, lon: 35.235 }
    ],
    steps: [
      { label: 'Lifting the ark', ref: '2 Samuel 6:3-7', copy: 'The new cart sets out; Uzzah dies when he steadies the ark.', miles: 4, at: 0 },
      { label: 'Resting at Obed-Edom', ref: '2 Samuel 6:10-11', copy: 'The Lord blesses the household for three months.', miles: 3, at: 1 },
      { label: 'Dancing into Jerusalem', ref: '2 Samuel 6:14-15', copy: 'David dances before the Lord as the ark enters the city.', miles: 5, at: 2 }
    ]
  },
  {
    id: 'elijah-taken-up',
    title: 'Elijah Taken Up to Heaven',
    subtitle: 'A final walk from Gilgal to the Jordan',
    certainty: 'Approximate route',
    refs: [
      { book: '2KI', chFrom: 2, chTo: 2 }
    ],
    distance: 25,
    mode: 'Walking with Elisha',
    days: 'A single day',
    modern: 'Central highlands down to the Jordan near Jericho',
    note: 'This Gilgal lay in the hills near Bethel; the descent runs to Jericho and the Jordan where Elijah is taken up.',
    sources: [
      'Elijah and Elisha go down from Gilgal to Bethel, then Jericho (2 Kings 2:1-5).',
      'Elijah parts the Jordan with his cloak (2 Kings 2:8) near the Jericho crossing.',
      'He is taken up by a whirlwind and chariot of fire as Elisha watches (2 Kings 2:11).'
    ],
    points: [
      { ancient: 'Gilgal (in the hills)', modern: 'near Bethel', x: 16, y: 27.3, lat: 32.02, lon: 35.22 },
      { ancient: 'Bethel', modern: 'Beitin, West Bank', x: 16, y: 51.3, lat: 31.93, lon: 35.22 },
      { ancient: 'Jericho', modern: 'Jericho', x: 65.9, y: 67.4, lat: 31.87, lon: 35.44 },
      { ancient: 'The Jordan', modern: 'Jordan River', x: 84, y: 72.7, lat: 31.85, lon: 35.52 }
    ],
    steps: [
      { label: 'Down to Bethel', ref: '2 Kings 2:1-3', copy: 'Elisha refuses to leave his master’s side.', miles: 10, at: 1 },
      { label: 'On to Jericho', ref: '2 Kings 2:4-5', copy: 'The company of prophets watches them pass.', miles: 12, at: 2 },
      { label: 'Crossing the Jordan', ref: '2 Kings 2:8', copy: 'Elijah strikes the water and they cross on dry ground.', miles: 3, at: 3 },
      { label: 'Taken up', ref: '2 Kings 2:11-12', copy: 'A chariot of fire separates them and Elijah goes up.', miles: 0, at: 3 }
    ]
  },
  {
    id: 'naaman-healed',
    title: 'Naaman Comes to Be Healed',
    subtitle: 'From Damascus to the Jordan and clean again',
    certainty: 'Known cities, simplified route',
    refs: [
      { book: '2KI', chFrom: 5, chTo: 5 }
    ],
    distance: 140,
    mode: 'Chariots and horses',
    days: 'Several travel days each way',
    modern: 'Damascus down to Samaria and the Jordan',
    note: 'Damascus and Samaria are firmly located; Naaman washed in the Jordan, the river of Israel he first despised.',
    sources: [
      'Naaman, commander of Aram, comes from Damascus to the king of Israel in Samaria (2 Kings 5:5-6).',
      'Elisha sends him to wash seven times in the Jordan (2 Kings 5:10).',
      'He prefers the rivers of Damascus at first, but obeys and is healed (2 Kings 5:12-14).'
    ],
    points: [
      { ancient: 'Damascus', modern: 'Damascus, Syria', x: 70.8, y: 16, lat: 33.51, lon: 36.29 },
      { ancient: 'Samaria', modern: 'Sebastia, West Bank', x: 29.2, y: 71.4, lat: 32.28, lon: 35.19 },
      { ancient: 'The Jordan', modern: 'Jordan River', x: 42.8, y: 84, lat: 32, lon: 35.55 }
    ],
    steps: [
      { label: 'Leaving Damascus', ref: '2 Kings 5:5-7', copy: 'Naaman sets out with silver, gold and a letter to the king of Israel.', miles: 90, at: 1 },
      { label: 'Sent to the Jordan', ref: '2 Kings 5:9-12', copy: 'Elisha sends word: wash in the Jordan seven times. Naaman goes away angry.', at: 1 },
      { label: 'Healed in the river', ref: '2 Kings 5:13-14', copy: 'He dips seven times, and his flesh is restored like a young child\'s.', miles: 30, at: 2 },
      { label: 'Back to Elisha', ref: '2 Kings 5:15-19', copy: 'He returns to Elisha and says there is no God in all the earth except in Israel.', miles: 30, at: 1 }
    ]
  },
  {
    id: 'jonah-nineveh',
    title: 'Jonah Flees, Then Goes to Nineveh',
    subtitle: 'Joppa toward Tarshish, redirected to Nineveh',
    certainty: 'Known ports, Tarshish debated',
    refs: [
      { book: 'JON', chFrom: 1, chTo: 3 }
    ],
    distance: 600,
    mode: 'Ship, then overland',
    days: 'Weeks, with three days inside the fish',
    modern: 'Israel’s coast, the sea, then northern Iraq',
    note: 'Joppa and Nineveh are known; where the storm struck and where Jonah was put ashore are not recorded.',
    sources: [
      'Jonah goes down to Joppa to sail for Tarshish, away from the Lord (Jonah 1:3).',
      'Tarshish is usually identified with the far western Mediterranean (Spain), the opposite direction from Nineveh.',
      'Nineveh, the great Assyrian city, is securely located across the Tigris from modern Mosul (Jonah 3:3).'
    ],
    points: [
      { ancient: 'Joppa', modern: 'Jaffa, Tel Aviv', x: 25, y: 85, lat: 32.05, lon: 34.75 },
      { ancient: 'Out at sea', modern: 'the Mediterranean (spot unknown)', x: 15, y: 76, lat: 32.6, lon: 33.3 },
      { ancient: 'Nineveh', modern: 'near Mosul, Iraq', x: 85, y: 15, lat: 36.36, lon: 43.15 }
    ],
    steps: [
      { label: 'Sailing from Joppa', ref: 'Jonah 1:3', copy: 'Running from the Lord, Jonah pays the fare and boards a ship bound for Tarshish.', at: 0 },
      { label: 'The storm and the fish', ref: 'Jonah 1:4-17', copy: 'A great storm rises; Jonah is thrown overboard and swallowed by a great fish.', miles: 100, at: 1, by: 'sea' },
      { label: 'Preaching in Nineveh', ref: 'Jonah 3:1-10', copy: 'Sent a second time, Jonah goes to Nineveh; the city believes God and turns from its evil.', miles: 600, at: 2 }
    ]
  },
  {
    id: 'magi-to-bethlehem',
    title: 'The Magi to Bethlehem',
    subtitle: 'From the East to Jerusalem and the child',
    certainty: 'Origin debated, cities known',
    refs: [
      { book: 'MAT', chFrom: 2, chTo: 2 }
    ],
    distance: 900,
    mode: 'Long caravan from the East',
    days: 'Months of caravan travel',
    modern: 'From the region of Iraq/Iran to the Bethlehem area',
    note: 'Matthew says only that the Magi came \'from the east\'; their homeland and road are not recorded.',
    sources: [
      'The Magi come "from the East" to Jerusalem following a star (Matthew 2:1-2); their exact country is not named.',
      'Herod’s scribes point them to Bethlehem from Micah 5:2 (Matthew 2:5-6).',
      'Bethlehem lies about six miles south of Jerusalem, a short final leg.'
    ],
    points: [
      { ancient: 'The East', modern: 'east of Judea (Persia and Babylon are common guesses)', x: 85, y: 15, lat: 33, lon: 45.5 },
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 15, y: 81, lat: 31.78, lon: 35.23 },
      { ancient: 'Bethlehem', modern: 'Bethlehem, West Bank', x: 15, y: 85, lat: 31.7, lon: 35.2 }
    ],
    steps: [
      { label: 'Following the star', ref: 'Matthew 2:1-2', copy: 'Magi from the east arrive in Jerusalem asking where the newborn king of the Jews is.', miles: 850, at: 1 },
      { label: 'Sent to Bethlehem', ref: 'Matthew 2:3-9', copy: 'Herod sends them to Bethlehem and asks them to report back; the star goes ahead of them.', miles: 6, at: 2 },
      { label: 'Worship and gifts', ref: 'Matthew 2:10-11', copy: 'They find the child with Mary, bow down to worship him, and offer gold, frankincense and myrrh.', at: 2 },
      { label: 'Home by another way', ref: 'Matthew 2:12', copy: 'Warned in a dream not to go back to Herod, they return to their country by another route.', miles: 850, at: 0 }
    ]
  },
  {
    id: 'flight-to-egypt',
    title: 'The Flight to Egypt',
    subtitle: 'Bethlehem to Egypt, then home to Nazareth',
    certainty: 'Representative route',
    refs: [
      { book: 'MAT', chFrom: 2, chTo: 2 }
    ],
    distance: 350,
    mode: 'Family travel by night',
    days: 'Days of travel each way',
    modern: 'Bethlehem down to Egypt, back up to Galilee',
    note: 'The Gospel names the destinations (Egypt, then Nazareth) but not the road; a coastal route is most likely.',
    sources: [
      'An angel warns Joseph to flee to Egypt from Herod (Matthew 2:13-14).',
      'They stay until Herod dies, fulfilling "Out of Egypt I called my son" (Matthew 2:15).',
      'Warned again, they settle in Nazareth in Galilee rather than Judea (Matthew 2:22-23).'
    ],
    points: [
      { ancient: 'Bethlehem', modern: 'Bethlehem, West Bank', x: 82.3, y: 49, lat: 31.7, lon: 35.2 },
      { ancient: 'Egypt', modern: 'Nile Delta, Egypt', x: 16, y: 71.5, lat: 30.6, lon: 31.4 },
      { ancient: 'Nazareth', modern: 'Nazareth, Israel', x: 84, y: 28.5, lat: 32.7, lon: 35.3 }
    ],
    steps: [
      { label: 'Fleeing by night', ref: 'Matthew 2:14', copy: 'Joseph takes the child and his mother and leaves for Egypt.', miles: 200, at: 1 },
      { label: 'Safe until Herod dies', ref: 'Matthew 2:15', copy: 'They remain in Egypt until it is safe to return.', miles: 0, at: 1 },
      { label: 'Home to Nazareth', ref: 'Matthew 2:22-23', copy: 'They settle in Galilee, in the town of Nazareth.', miles: 150, at: 2 }
    ]
  },
  {
    id: 'boy-jesus-temple',
    title: 'The Boy Jesus at the Temple',
    subtitle: 'A Passover pilgrimage from Nazareth to Jerusalem',
    certainty: 'Representative pilgrim route',
    refs: [
      { book: 'LUK', chFrom: 2, chTo: 2 }
    ],
    distance: 90,
    mode: 'Pilgrim caravan on foot',
    days: '4-5 travel days each way',
    modern: 'Nazareth down to Jerusalem and back',
    note: 'Nazareth and Jerusalem are known; Luke says only that the family went a day\'s journey before missing him, so that spot is approximate.',
    sources: [
      'Jesus’ family went to Jerusalem every year for the Passover (Luke 2:41).',
      'At twelve he stayed behind; they found him after three days in the temple (Luke 2:46).',
      'Pilgrim companies traveled together, which is why he was missed only after a day’s journey (Luke 2:44).'
    ],
    points: [
      { ancient: 'Nazareth', modern: 'Nazareth, Israel', x: 85, y: 15, lat: 32.7, lon: 35.3 },
      { ancient: 'A day\'s journey out', modern: 'north of Jerusalem (spot unknown)', x: 55, y: 64, lat: 32.05, lon: 35.27 },
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 15, y: 85, lat: 31.78, lon: 35.23 }
    ],
    steps: [
      { label: 'Up for the Passover', ref: 'Luke 2:41-42', copy: 'When Jesus is twelve, the family goes up to Jerusalem for the feast, as they do every year.', miles: 75, at: 2 },
      { label: 'Left behind', ref: 'Luke 2:43-45', copy: 'Heading home, they travel a day before realizing he isn\'t with them, and they turn back to look for him.', miles: 20, at: 1 },
      { label: 'Found in the temple', ref: 'Luke 2:46-50', copy: 'After three days they find him in the temple, sitting among the teachers, listening and asking questions.', miles: 20, at: 2 },
      { label: 'Home to Nazareth', ref: 'Luke 2:51-52', copy: 'He goes down to Nazareth with them and is obedient to them, growing in wisdom and stature.', miles: 75, at: 0 }
    ]
  },
  {
    id: 'road-to-damascus',
    title: 'Saul on the Road to Damascus',
    subtitle: 'From Jerusalem toward Damascus, struck by light',
    certainty: 'Known cities, route simplified',
    refs: [
      { book: 'ACT', chFrom: 9, chTo: 9 }
    ],
    distance: 150,
    mode: 'Mounted with companions',
    days: 'About a week of travel',
    modern: 'Jerusalem northeast to Damascus, Syria',
    note: 'Jerusalem and Damascus are fixed; the conversion happened as Saul "neared Damascus" (Acts 9:3).',
    sources: [
      'Saul gets letters to the synagogues in Damascus to arrest believers (Acts 9:1-2).',
      'A light from heaven stops him as he approaches the city (Acts 9:3-6).',
      'Blinded, he is led the rest of the way into Damascus to Straight Street (Acts 9:8-11).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 15, y: 85, lat: 31.78, lon: 35.23 },
      { ancient: 'Near Damascus', modern: 'approach to Damascus', x: 79, y: 17, lat: 33.45, lon: 36.2 },
      { ancient: 'Damascus', modern: 'Damascus, Syria', x: 85, y: 15, lat: 33.51, lon: 36.29 }
    ],
    steps: [
      { label: 'Setting out to persecute', ref: 'Acts 9:1-2', copy: 'Still breathing threats against the disciples, Saul gets letters to arrest believers in Damascus.', at: 0 },
      { label: 'The light from heaven', ref: 'Acts 9:3-6', copy: 'As he nears Damascus a light from heaven flashes around him, and a voice asks, “Saul, Saul, why do you persecute Me?”', miles: 135, at: 1 },
      { label: 'Led into the city', ref: 'Acts 9:8-9', copy: 'Blinded, he is led by the hand into Damascus, and for three days he neither eats nor drinks.', miles: 5, at: 2 },
      { label: 'Ananias', ref: 'Acts 9:10-19', copy: 'Ananias lays his hands on him; something like scales falls from his eyes, and he is baptized.', at: 2 }
    ]
  },
  {
    id: 'philip-ethiopian',
    title: 'Philip and the Ethiopian',
    subtitle: 'On the desert road from Jerusalem to Gaza',
    certainty: 'Approximate route',
    refs: [
      { book: 'ACT', chFrom: 8, chTo: 8 }
    ],
    distance: 60,
    mode: 'Chariot meeting on the road',
    days: 'A day’s journey',
    modern: 'Jerusalem southwest toward Gaza, then the coast',
    note: 'Luke places the meeting on the desert road that goes down from Jerusalem to Gaza; the exact spot is not recorded.',
    sources: [
      'An angel sends Philip to the road that goes down from Jerusalem to Gaza (Acts 8:26).',
      'He meets an Ethiopian official reading Isaiah and explains the gospel (Acts 8:27-35).',
      'After the baptism Philip is found at Azotus and preaches up to Caesarea (Acts 8:40).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 85, y: 23, lat: 31.78, lon: 35.23 },
      { ancient: 'The desert road', modern: 'road from Jerusalem toward Gaza', x: 39, y: 85, lat: 31.62, lon: 34.85 },
      { ancient: 'Azotus', modern: 'Ashdod, Israel', x: 15, y: 15, lat: 31.8, lon: 34.65 }
    ],
    steps: [
      { label: 'Sent to the Gaza road', ref: 'Acts 8:26-29', copy: 'An angel sends Philip to the desert road, where an Ethiopian official sits in his chariot reading.', miles: 25, at: 1 },
      { label: 'The chariot and Isaiah', ref: 'Acts 8:30-35', copy: 'He is reading Isaiah, and Philip tells him the good news about Jesus, beginning with that very passage.', at: 1 },
      { label: 'Baptized by the road', ref: 'Acts 8:36-39', copy: 'They come to some water and the man is baptized; he goes on his way rejoicing.', at: 1 },
      { label: 'Found at Azotus', ref: 'Acts 8:40', copy: 'Philip appears at Azotus and preaches the gospel in all the towns until he reaches Caesarea.', miles: 15, at: 2 }
    ]
  },
  {
    id: 'peter-cornelius',
    title: 'Peter to Cornelius',
    subtitle: 'From Joppa up the coast to Caesarea',
    certainty: 'Known cities, simplified route',
    refs: [
      { book: 'ACT', chFrom: 10, chTo: 10 }
    ],
    distance: 35,
    mode: 'Walking the coastal road',
    days: 'About two days (Acts 10:23-24)',
    modern: 'Jaffa up the coast to Caesarea, Israel',
    note: 'Joppa and Caesarea are firmly located on the coast; this short trip opened the gospel to the Gentiles.',
    sources: [
      'Peter is staying in Joppa with Simon the tanner when messengers arrive (Acts 10:5-6, 17-18).',
      'He travels with them to Caesarea, the Roman provincial capital, the next day (Acts 10:23-24).',
      'At Cornelius’ house the Spirit falls on the Gentiles (Acts 10:44-48).'
    ],
    points: [
      { ancient: 'Joppa', modern: 'Jaffa, Tel Aviv', x: 15, y: 85, lat: 32.05, lon: 34.75 },
      { ancient: 'Caesarea', modern: 'Caesarea, Israel', x: 85, y: 15, lat: 32.5, lon: 34.89 }
    ],
    steps: [
      { label: 'The vision in Joppa', ref: 'Acts 10:9-16', copy: 'Peter sees the sheet of animals: "Do not call unclean."', miles: 0, at: 0 },
      { label: 'Going to Caesarea', ref: 'Acts 10:23-24', copy: 'He travels up the coast with the messengers.', miles: 30, at: 1 },
      { label: 'The Spirit on the Gentiles', ref: 'Acts 10:44-48', copy: 'Cornelius’ household believes and is baptized.', miles: 5, at: 1 }
    ]
  },
  {
    id: 'road-to-emmaus',
    title: 'The Road to Emmaus',
    subtitle: 'Two disciples meet the risen Jesus',
    certainty: 'Emmaus location debated',
    refs: [
      { book: 'LUK', chFrom: 24, chTo: 24 }
    ],
    distance: 14,
    mode: 'Walking and back',
    days: 'A single afternoon and evening',
    modern: 'Jerusalem out to a nearby village and back',
    note: 'Emmaus has several proposed sites. Luke 24:13 puts it about seven miles from Jerusalem, so the map uses el-Qubeibeh, one site at that distance.',
    sources: [
      'Two disciples walk to Emmaus, about sixty stadia (seven miles) from Jerusalem (Luke 24:13).',
      'The risen Jesus joins them unrecognized and opens the Scriptures (Luke 24:27).',
      'They recognize him in the breaking of bread and hurry back to Jerusalem (Luke 24:31-33).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 85, y: 85, lat: 31.78, lon: 35.23 },
      { ancient: 'On the road', modern: 'Judean hills', x: 50, y: 50, lat: 31.81, lon: 35.18 },
      { ancient: 'Emmaus', modern: 'el-Qubeibeh (one proposed site)', x: 15, y: 15, lat: 31.84, lon: 35.13 }
    ],
    steps: [
      { label: 'Walking and talking', ref: 'Luke 24:13-16', copy: 'Two disciples talk over everything that has happened as Jesus himself comes near, but they don\'t recognize him.', miles: 3, at: 1 },
      { label: 'Opening the Scriptures', ref: 'Luke 24:25-27', copy: 'Beginning with Moses and all the Prophets, he explains what was written about himself.', at: 1 },
      { label: 'Known in the breaking of bread', ref: 'Luke 24:28-32', copy: 'At the table he breaks the bread; their eyes are opened, and he vanishes from their sight.', miles: 4, at: 2 },
      { label: 'Back to Jerusalem', ref: 'Luke 24:33-35', copy: 'That same hour they return to Jerusalem and find the Eleven saying, “The Lord has indeed risen and has appeared to Simon!”', miles: 7, at: 0 }
    ]
  },
  {
    id: 'jesus-through-samaria',
    title: 'Jesus Through Samaria',
    subtitle: 'Judea to Galilee by the well of Sychar',
    certainty: 'Representative route',
    refs: [
      { book: 'JHN', chFrom: 4, chTo: 4 }
    ],
    distance: 70,
    mode: 'Walking the ridge road',
    days: '2-3 travel days',
    modern: 'Judea north through the West Bank to Galilee',
    note: 'John 4:4 says Jesus "had to pass through Samaria," the direct ridge route most Jews avoided.',
    sources: [
      'Jesus leaves Judea for Galilee and goes through Samaria (John 4:3-4).',
      'He rests at Jacob’s well near Sychar (Shechem) and speaks with the Samaritan woman (John 4:5-6).',
      'Many Samaritans believe, and he continues on into Galilee (John 4:39-43).'
    ],
    points: [
      { ancient: 'Judea', modern: 'near Jerusalem', x: 46.7, y: 84, lat: 31.78, lon: 35.23 },
      { ancient: 'Sychar (Jacob’s well)', modern: 'near Nablus, West Bank', x: 49.7, y: 53.9, lat: 32.21, lon: 35.28 },
      { ancient: 'Galilee', modern: 'Cana / Galilee', x: 53.3, y: 16, lat: 32.75, lon: 35.34 }
    ],
    steps: [
      { label: 'Leaving Judea', ref: 'John 4:3-4', copy: 'He leaves Judea for Galilee, and he has to pass through Samaria.', at: 0 },
      { label: 'The woman at the well', ref: 'John 4:5-26', copy: 'Tired at Jacob\'s well near Sychar, Jesus offers a Samaritan woman living water.', miles: 35, at: 1 },
      { label: 'Samaritans believe', ref: 'John 4:39-42', copy: 'He stays two days, and many more believe: “This man truly is the Christ, the Savior of the world.”', at: 1 },
      { label: 'On to Galilee', ref: 'John 4:43-46', copy: 'After two days he goes on to Galilee and comes again to Cana.', miles: 35, at: 2 }
    ]
  },
  {
    id: 'jesus-tyre-sidon',
    title: 'Jesus Withdraws to Tyre and Sidon',
    subtitle: 'North to the coast, back through the Decapolis',
    certainty: 'Representative route',
    refs: [
      { book: 'MRK', chFrom: 7, chTo: 7 }
    ],
    distance: 120,
    mode: 'Walking with the disciples',
    days: 'Several days with ministry stops',
    modern: 'Galilee up to Lebanon’s coast and back east',
    note: 'Mark 7 traces a wide northern loop: from Galilee to Tyre and Sidon, then back to the Sea of Galilee via the Decapolis.',
    sources: [
      'Jesus withdraws to the region of Tyre (Mark 7:24) and heals the Syrophoenician woman’s daughter.',
      'He returns through Sidon and the region of the Decapolis (Mark 7:31).',
      'Tyre and Sidon are well-known Phoenician coastal cities north of Galilee.'
    ],
    points: [
      { ancient: 'Capernaum', modern: 'north shore of Galilee', x: 58.5, y: 69.1, lat: 32.88, lon: 35.57 },
      { ancient: 'Tyre', modern: 'Tyre, Lebanon', x: 34.3, y: 38.7, lat: 33.27, lon: 35.2 },
      { ancient: 'Sidon', modern: 'Sidon, Lebanon', x: 45.4, y: 16, lat: 33.56, lon: 35.37 },
      { ancient: 'Decapolis', modern: 'east of the Sea of Galilee', x: 65.7, y: 84, lat: 32.69, lon: 35.68 }
    ],
    steps: [
      { label: 'To the region of Tyre', ref: 'Mark 7:24', copy: 'He goes away to the region of Tyre and wants no one to know, but he cannot stay hidden.', miles: 35, at: 1 },
      { label: 'The Syrophoenician woman', ref: 'Mark 7:25-30', copy: 'A Gentile woman begs him for her daughter; because of her answer, the demon leaves the girl.', at: 1 },
      { label: 'Through Sidon', ref: 'Mark 7:31', copy: 'He goes on through Sidon.', miles: 25, at: 2 },
      { label: 'Into the Decapolis', ref: 'Mark 7:31-37', copy: 'Back at the Sea of Galilee in the region of the Ten Cities, he heals a man who is deaf and can hardly speak.', miles: 70, at: 3 }
    ]
  },
  {
    id: 'paul-night-caesarea',
    title: 'Paul’s Night March to Caesarea',
    subtitle: 'Escorted from Jerusalem to escape a plot',
    certainty: 'Known cities, route simplified',
    refs: [
      { book: 'ACT', chFrom: 23, chTo: 23 }
    ],
    distance: 65,
    mode: 'Roman escort, by night then horse',
    days: 'Through the night and next day',
    modern: 'Jerusalem down to Antipatris and Caesarea',
    note: 'Acts names the route: foot-soldiers to Antipatris by night, then cavalry on to Caesarea.',
    sources: [
      'Over forty men vow to kill Paul, so the commander sends him out under heavy guard (Acts 23:12-23).',
      'The soldiers bring him by night to Antipatris (Acts 23:31).',
      'The cavalry take him the rest of the way to Caesarea and Governor Felix (Acts 23:32-33).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 63.6, y: 84, lat: 31.78, lon: 35.23 },
      { ancient: 'Antipatris', modern: 'Rosh HaAyin area', x: 39.6, y: 53.8, lat: 32.1, lon: 34.93 },
      { ancient: 'Caesarea', modern: 'Caesarea, Israel', x: 36.4, y: 16, lat: 32.5, lon: 34.89 }
    ],
    steps: [
      { label: 'The plot and the guard', ref: 'Acts 23:23-24', copy: 'Two hundred soldiers escort Paul out under cover of night.', miles: 0, at: 0 },
      { label: 'By night to Antipatris', ref: 'Acts 23:31', copy: 'The infantry bring him down to Antipatris.', miles: 35, at: 1 },
      { label: 'On to Caesarea', ref: 'Acts 23:32-33', copy: 'The horsemen deliver him and the letter to Felix.', miles: 30, at: 2 }
    ]
  },
  {
    id: 'lot-flees-sodom',
    title: 'Lot Flees Sodom',
    subtitle: 'Out of the doomed city to the little town of Zoar',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 19, chTo: 19 }
    ],
    distance: 12,
    mode: 'Fleeing on foot at dawn',
    days: 'A single morning',
    modern: 'The southern Dead Sea plain up into the hills',
    note: 'Sodom and Zoar are placed by most near the south end of the Dead Sea; the exact sites are debated.',
    sources: [
      'The cities of the plain lay in the Jordan valley near the Dead Sea (Genesis 13:10-12).',
      'The angels send Lot to Zoar, a small town close enough to reach before sunrise (Genesis 19:22-23).',
      'Lot afterward leaves Zoar to live in the hills with his two daughters (Genesis 19:30).'
    ],
    points: [
      { ancient: 'Sodom', modern: 'Southern Dead Sea plain', x: 16, y: 59.9, lat: 31.05, lon: 35.4 },
      { ancient: 'Zoar', modern: 'Ghor es-Safi area, Jordan', x: 40, y: 60, lat: 31.05, lon: 35.47 },
      { ancient: 'The hills', modern: 'Highlands east of the Dead Sea', x: 84, y: 40.1, lat: 31.1, lon: 35.6 }
    ],
    steps: [
      { label: 'Seized by the hand', ref: 'Genesis 19:15-16', copy: 'The angels grab Lot, his wife, and daughters and rush them out of the city.', miles: 1, at: 0 },
      { label: 'Escape to Zoar', ref: 'Genesis 19:22-23', copy: 'Lot reaches the little town just as the sun rises over the land.', miles: 8, at: 1 },
      { label: 'Up to the hills', ref: 'Genesis 19:30', copy: 'Afraid to stay in Zoar, Lot goes up to live in a cave in the highlands.', miles: 3, at: 2 }
    ]
  },
  {
    id: 'abraham-rescue-lot',
    title: 'Abraham Rescues Lot',
    subtitle: 'A night pursuit of four kings as far as Dan and beyond',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 14, chTo: 14 }
    ],
    distance: 150,
    mode: 'Armed pursuit',
    days: 'Several days of pursuit and return',
    modern: 'Hebron north to the Dan/Damascus region and back',
    note: 'Hobah is located "north of Damascus"; its precise site is unknown.',
    sources: [
      'Abram was living by the oaks of Mamre at Hebron when he heard Lot was captured (Genesis 14:13-14).',
      'He pursued the kings as far as Dan in the far north of Canaan (Genesis 14:14).',
      'The chase continued to Hobah, north of Damascus, before Abram returned (Genesis 14:15-17).'
    ],
    points: [
      { ancient: 'Hebron (Mamre)', modern: 'Hebron, West Bank', x: 32.7, y: 84, lat: 31.53, lon: 35.1 },
      { ancient: 'Dan', modern: 'Tel Dan, Israel', x: 47.9, y: 27.5, lat: 33.25, lon: 35.65 },
      { ancient: 'Hobah', modern: 'North of Damascus, Syria', x: 67.3, y: 16, lat: 33.6, lon: 36.35 },
      { ancient: 'King\'s Valley', modern: 'Near Jerusalem', x: 36.3, y: 76.1, lat: 31.77, lon: 35.23 }
    ],
    steps: [
      { label: 'News at Mamre', ref: 'Genesis 14:13-14', copy: 'Abram arms 318 trained men born in his household and sets out.', miles: 0, at: 0 },
      { label: 'Pursuit to Dan', ref: 'Genesis 14:14-15', copy: 'He overtakes the kings, divides his forces by night, and routs them.', miles: 120, at: 1 },
      { label: 'Beyond Damascus', ref: 'Genesis 14:15', copy: 'He chases them to Hobah, north of Damascus, recovering all the people and goods.', miles: 30, at: 2 },
      { label: 'Met by Melchizedek', ref: 'Genesis 14:17-20', copy: 'Returning, he is blessed by Melchizedek in the King’s Valley.', miles: 0, at: 3 }
    ]
  },
  {
    id: 'balaam-pethor-moab',
    title: 'Balaam Comes to Moab',
    subtitle: 'From Pethor on the Euphrates to bless or curse Israel',
    certainty: 'Approximate route',
    refs: [
      { book: 'NUM', chFrom: 22, chTo: 24 }
    ],
    distance: 400,
    mode: 'Riding a donkey',
    days: 'Many days of travel',
    modern: 'The upper Euphrates down to the plains of Moab',
    note: 'Pethor lay near the Euphrates in Aram-Naharaim; the exact tell is uncertain.',
    sources: [
      'Balak’s messengers summon Balaam from Pethor, near the River, in his native land (Numbers 22:5).',
      'Balaam saddles his donkey and travels to the princes of Moab (Numbers 22:21).',
      'He meets Balak at the edge of his territory by the Arnon and goes up to the high places (Numbers 22:36-41).'
    ],
    points: [
      { ancient: 'Pethor', modern: 'upper Euphrates, Syria', x: 86, y: 10, lat: 36.67, lon: 38.12 },
      { ancient: 'On the road', modern: 'on the way to Moab (spot unknown)', x: 28, y: 73, lat: 32.3, lon: 36.1 },
      { ancient: 'City of Moab', modern: 'by the Arnon gorge, Jordan', x: 15, y: 85, lat: 31.46, lon: 35.65 },
      { ancient: 'The heights of Moab', modern: 'Bamoth-baal, Pisgah and Peor', x: 17, y: 81, lat: 31.77, lon: 35.72 }
    ],
    steps: [
      { label: 'Summoned from Pethor', ref: 'Numbers 22:5-6', copy: 'Balak sends for Balaam to curse the people camped before him.', miles: 0, at: 0 },
      { label: 'The donkey and the angel', ref: 'Numbers 22:21-31', copy: 'On the way the donkey sees the angel of the Lord and turns aside.', miles: 380, at: 1 },
      { label: 'Met at the border', ref: 'Numbers 22:36', copy: 'Balak goes out to meet him at the city of Moab on the Arnon.', miles: 15, at: 2 },
      { label: 'Blessing on the heights', ref: 'Numbers 23:11-12', copy: 'From the high places Balaam blesses Israel instead of cursing.', miles: 5, at: 3 }
    ]
  },
  {
    id: 'israel-edom-detour',
    title: 'Israel Skirts Edom',
    subtitle: 'From Kadesh around Edom to the plains of Moab',
    certainty: 'Approximate route',
    refs: [
      { book: 'NUM', chFrom: 20, chTo: 21 }
    ],
    distance: 180,
    mode: 'Wilderness march',
    days: 'A long detour of many weeks',
    modern: 'The Negev wilderness around to the Jordan valley',
    note: 'Mount Hor and the exact line around Edom are approximate; the route avoids Edomite territory.',
    sources: [
      'Edom refuses passage, so Israel turns away from its border (Numbers 20:18-21).',
      'Aaron dies on Mount Hor on the edge of Edom (Numbers 20:22-28).',
      'They go around Edom by the Red Sea road and camp in the plains of Moab (Numbers 21:4; 22:1).'
    ],
    points: [
      { ancient: 'Kadesh', modern: 'Wilderness of Zin', x: 15, y: 71, lat: 30.6, lon: 34.5 },
      { ancient: 'Mount Hor', modern: 'Edom border highlands', x: 57, y: 85, lat: 30.3, lon: 35.4 },
      { ancient: 'Around Edom', modern: 'east of Edom (route approximate)', x: 85, y: 80, lat: 30.4, lon: 36 },
      { ancient: 'Plains of Moab', modern: 'Jordan Valley across from Jericho', x: 66, y: 15, lat: 31.85, lon: 35.6 }
    ],
    steps: [
      { label: 'Turned back at Edom', ref: 'Numbers 20:20-21', copy: 'Edom comes out with a strong army, and Israel turns aside.', miles: 40, at: 0 },
      { label: 'Aaron dies on Mount Hor', ref: 'Numbers 20:27-28', copy: 'Aaron is stripped of his garments; Eleazar takes his place.', miles: 30, at: 1 },
      { label: 'Around to Moab', ref: 'Numbers 21:4', copy: 'They set out by way of the Red Sea to go around the land of Edom.', miles: 90, at: 2 },
      { label: 'Camped by the Jordan', ref: 'Numbers 22:1', copy: 'Israel encamps in the plains of Moab beyond the Jordan at Jericho.', miles: 20, at: 3 }
    ]
  },
  {
    id: 'joshua-spies-jericho',
    title: 'The Spies at Jericho',
    subtitle: 'From the camp at Shittim across to Jericho and back',
    certainty: 'Approximate route',
    refs: [
      { book: 'JOS', chFrom: 2, chTo: 3 }
    ],
    distance: 14,
    mode: 'Secret scouting on foot',
    days: 'About three days',
    modern: 'The eastern Jordan plain across to Jericho',
    note: 'Shittim (Abel-shittim) and the Jordan crossing point are placed in the plains opposite Jericho.',
    sources: [
      'Joshua sends two spies from Shittim to view the land and Jericho (Joshua 2:1).',
      'Rahab hides them and they escape to the hills for three days (Joshua 2:15-16, 22).',
      'Israel then crosses the Jordan from Shittim opposite Jericho (Joshua 3:1, 16).'
    ],
    points: [
      { ancient: 'Shittim', modern: 'Plains of Moab', x: 85, y: 50, lat: 31.87, lon: 35.62 },
      { ancient: 'Jericho', modern: 'Tell es-Sultan, Jericho', x: 28, y: 50, lat: 31.87, lon: 35.44 },
      { ancient: 'The hills', modern: 'hills west of Jericho', x: 15, y: 15, lat: 31.9, lon: 35.4 },
      { ancient: 'The Jordan', modern: 'Jordan River near Jericho', x: 63, y: 85, lat: 31.84, lon: 35.55 }
    ],
    steps: [
      { label: 'Rahab hides the spies', ref: 'Joshua 2:1-7', copy: 'Two spies from Shittim lodge at Rahab\'s house in Jericho, and she hides them on her roof.', miles: 10, at: 1 },
      { label: 'Let down the wall', ref: 'Joshua 2:15-22', copy: 'She lowers them by a rope through her window, and they hide in the hills for three days.', miles: 3, at: 2 },
      { label: 'Report to Joshua', ref: 'Joshua 2:23-24', copy: 'They cross back and tell Joshua the Lord has given the land into their hands.', miles: 12, at: 0 },
      { label: 'Crossing the Jordan', ref: 'Joshua 3:14-17', copy: 'The waters stand up in a heap, and Israel crosses over on dry ground.', miles: 5, at: 3 }
    ]
  },
  {
    id: 'gideon-midian-pursuit',
    title: 'Gideon Pursues Midian',
    subtitle: 'From the spring of Harod across the Jordan to Karkor',
    certainty: 'Approximate route',
    refs: [
      { book: 'JDG', chFrom: 7, chTo: 8 }
    ],
    distance: 100,
    mode: 'Pursuit with 300 men',
    days: 'A relentless chase',
    modern: 'The Jezreel valley east across the Jordan into Gilead',
    note: 'Karkor lay east of the Jordan; its exact site in the eastern desert is uncertain.',
    sources: [
      'Gideon’s 300 are chosen by how they drank at the spring of Harod (Judges 7:5-7).',
      'The Midianites flee toward the Jordan and the fords are seized (Judges 7:22-24).',
      'Gideon crosses the Jordan and overtakes the kings at Karkor (Judges 8:4-12).'
    ],
    points: [
      { ancient: 'Spring of Harod', modern: 'Ain Jalut, Jezreel valley', x: 15, y: 15, lat: 32.55, lon: 35.36 },
      { ancient: 'The Jordan', modern: 'Jordan crossing (spot unknown)', x: 30, y: 62, lat: 32.25, lon: 35.55 },
      { ancient: 'Succoth', modern: 'Tell Deir Alla, Jordan valley', x: 35, y: 70, lat: 32.2, lon: 35.62 },
      { ancient: 'Penuel', modern: 'Tulul edh-Dhahab, on the Jabbok (likely)', x: 40, y: 73, lat: 32.18, lon: 35.68 },
      { ancient: 'Karkor', modern: 'eastern desert, Jordan', x: 85, y: 85, lat: 32.1, lon: 36.25 }
    ],
    steps: [
      { label: 'The 300 at the spring', ref: 'Judges 7:1-8', copy: 'God keeps only the three hundred men who lapped the water and sends the rest home.', at: 0 },
      { label: 'Torches and trumpets', ref: 'Judges 7:19-22', copy: 'At night the 300 blow trumpets and smash their jars, and the Midianite camp turns on itself and flees.', at: 0 },
      { label: 'Seizing the waters', ref: 'Judges 7:24-25', copy: 'The men of Ephraim take the waters as far as the Jordan and capture the commanders Oreb and Zeeb.', miles: 30, at: 1 },
      { label: 'Faint yet pursuing', ref: 'Judges 8:4-7', copy: 'Gideon\'s 300 cross the Jordan, exhausted, but the officials of Succoth refuse them bread.', miles: 5, at: 2 },
      { label: 'Penuel refuses too', ref: 'Judges 8:8-9', copy: 'The men of Penuel give the same answer.', miles: 4, at: 3 },
      { label: 'Overtaking at Karkor', ref: 'Judges 8:10-12', copy: 'He surprises the camp and captures the two kings of Midian, Zebah and Zalmunna.', miles: 40, at: 4 }
    ]
  },
  {
    id: 'david-goliath-elah',
    title: 'David and Goliath',
    subtitle: 'From Bethlehem to the Valley of Elah and on to Jerusalem',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 17, chTo: 17 }
    ],
    distance: 25,
    mode: 'Errand on foot',
    days: 'A day each way',
    modern: 'The Judean hills west to the Elah valley',
    note: 'The Valley of Elah is securely located; Goliath’s head was later brought to Jerusalem.',
    sources: [
      'Jesse sends David from Bethlehem to his brothers in the camp (1 Samuel 17:17-20).',
      'The armies face off in the Valley of Elah between Socoh and Azekah (1 Samuel 17:1-3).',
      'David takes the Philistine’s head to Jerusalem afterward (1 Samuel 17:54).'
    ],
    points: [
      { ancient: 'Bethlehem', modern: 'Bethlehem, West Bank', x: 76.4, y: 60.4, lat: 31.7, lon: 35.2 },
      { ancient: 'Valley of Elah', modern: 'Wadi es-Sunt', x: 16, y: 63.3, lat: 31.69, lon: 34.96 },
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 84, y: 36.7, lat: 31.78, lon: 35.23 }
    ],
    steps: [
      { label: 'Sent with provisions', ref: '1 Samuel 17:17-18', copy: 'David carries bread and cheeses to his brothers and the commander.', miles: 12, at: 1 },
      { label: 'The stone and the sling', ref: '1 Samuel 17:48-49', copy: 'David runs to meet Goliath and strikes him down with a single stone.', miles: 0, at: 1 },
      { label: 'The head to Jerusalem', ref: '1 Samuel 17:54', copy: 'David takes the Philistine’s head and brings it to Jerusalem.', miles: 13, at: 2 }
    ]
  },
  {
    id: 'absalom-david-flight',
    title: 'David Flees Absalom',
    subtitle: 'Out of Jerusalem across the Jordan to Mahanaim',
    certainty: 'Approximate route',
    refs: [
      { book: '2SA', chFrom: 15, chTo: 17 }
    ],
    distance: 60,
    mode: 'Fleeing on foot, weeping',
    days: 'A hurried flight over days',
    modern: 'Jerusalem down the Kidron, across the Jordan into Gilead',
    note: 'The text names the Kidron, the Mount of Olives, Bahurim and the Jordan crossing but not where on the Jordan they crossed. Bahurim is usually placed at Ras et-Tmim, just east of the Mount of Olives.',
    sources: [
      'David leaves Jerusalem, crossing the Kidron toward the wilderness (2 Samuel 15:23, 30).',
      'He is told to cross the Jordan quickly that night (2 Samuel 17:21-22).',
      'David comes to Mahanaim as Absalom crosses the Jordan after him (2 Samuel 17:24).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 15, y: 83, lat: 31.78, lon: 35.23 },
      { ancient: 'Mount of Olives', modern: 'east of Jerusalem', x: 18, y: 85, lat: 31.77, lon: 35.25 },
      { ancient: 'Bahurim', modern: 'Ras et-Tmim area (likely)', x: 21, y: 82, lat: 31.79, lon: 35.27 },
      { ancient: 'The Jordan', modern: 'Jordan valley (crossing point unknown)', x: 61, y: 56, lat: 31.95, lon: 35.55 },
      { ancient: 'Mahanaim', modern: 'Gilead, Jordan (site debated)', x: 77, y: 17, lat: 32.19, lon: 35.66 }
    ],
    steps: [
      { label: 'Across the Kidron', ref: '2 Samuel 15:13-23', copy: 'Warned that Israel has turned to Absalom, David leaves the city, and the whole land weeps as the people cross the Kidron.', at: 0 },
      { label: 'Weeping up the Mount of Olives', ref: '2 Samuel 15:30', copy: 'David goes up the Mount of Olives weeping, his head covered and his feet bare.', miles: 1, at: 1 },
      { label: 'Shimei curses', ref: '2 Samuel 16:5-13', copy: 'At Bahurim, Shimei curses David and throws stones, and David will not let his men silence him.', miles: 2, at: 2 },
      { label: 'Across by night', ref: '2 Samuel 17:21-22', copy: 'Warned to hurry, David\'s whole company crosses the Jordan; by daybreak no one is left behind.', miles: 20, at: 3 },
      { label: 'Safe at Mahanaim', ref: '2 Samuel 17:24-29', copy: 'David reaches Mahanaim, where friends bring beds, food and supplies for the weary people.', miles: 20, at: 4 }
    ]
  },
  {
    id: 'jesus-baptism-jordan',
    title: 'Baptism and Temptation',
    subtitle: 'From Nazareth to the Jordan and into the wilderness',
    certainty: 'Approximate route',
    refs: [
      { book: 'MAT', chFrom: 3, chTo: 4 }
    ],
    distance: 75,
    mode: 'Walking',
    days: 'Several days, then forty in the wilderness',
    modern: 'Galilee down to the lower Jordan and the Judean desert',
    note: 'The baptism site near the Jordan and the wilderness of the temptation are placed by tradition near Jericho.',
    sources: [
      'Jesus comes from Galilee to the Jordan to be baptized by John (Matthew 3:13).',
      'After his baptism he is led up by the Spirit into the wilderness (Matthew 4:1).',
      'John was baptizing in the Jordan in the region around Judea (Matthew 3:5-6).'
    ],
    points: [
      { ancient: 'Nazareth', modern: 'Nazareth, Israel', x: 42, y: 16, lat: 32.7, lon: 35.3 },
      { ancient: 'The Jordan', modern: 'Jordan near Jericho', x: 58, y: 81, lat: 31.84, lon: 35.55 },
      { ancient: 'Wilderness', modern: 'Judean desert', x: 48.4, y: 84, lat: 31.8, lon: 35.4 }
    ],
    steps: [
      { label: 'Coming to the Jordan', ref: 'Matthew 3:13', copy: 'Jesus comes from Galilee to John to be baptized.', miles: 65, at: 1 },
      { label: 'The heavens opened', ref: 'Matthew 3:16-17', copy: 'The Spirit descends like a dove and a voice speaks from heaven.', miles: 0, at: 1 },
      { label: 'Into the wilderness', ref: 'Matthew 4:1', copy: 'He is led up to be tempted, fasting forty days and forty nights.', miles: 10, at: 2 }
    ]
  },
  {
    id: 'jesus-cana-capernaum',
    title: 'First Sign and Capernaum',
    subtitle: 'From Cana down to Capernaum on the lake',
    certainty: 'Approximate route',
    refs: [
      { book: 'JHN', chFrom: 2, chTo: 2 }
    ],
    distance: 20,
    mode: 'Walking',
    days: 'A short journey',
    modern: 'Galilean hills down to the Sea of Galilee shore',
    note: 'Cana is most often identified with Khirbet Qana; Capernaum is securely located on the lake.',
    sources: [
      'Jesus turns water to wine at a wedding in Cana of Galilee (John 2:1-11).',
      'After this he goes down to Capernaum with his family and disciples (John 2:12).',
      'Capernaum becomes his base by the sea (Matthew 4:13).'
    ],
    points: [
      { ancient: 'Cana', modern: 'Khirbet Qana, Galilee (Kafr Kanna is the other candidate)', x: 15, y: 85, lat: 32.82, lon: 35.28 },
      { ancient: 'Capernaum', modern: 'Capernaum, Sea of Galilee', x: 84, y: 37.9, lat: 32.88, lon: 35.575 }
    ],
    steps: [
      { label: 'Water into wine', ref: 'John 2:7-9', copy: 'Jesus has the jars filled with water, and it becomes good wine.', miles: 0, at: 0 },
      { label: 'The first sign', ref: 'John 2:11', copy: 'This first of his signs manifests his glory, and his disciples believe.', miles: 0, at: 0 },
      { label: 'Down to Capernaum', ref: 'John 2:12', copy: 'He goes down to Capernaum and stays there a few days.', miles: 20, at: 1 }
    ]
  },
  {
    id: 'jesus-gerasenes',
    title: 'Crossing to the Gerasenes',
    subtitle: 'Across the Sea of Galilee to the country of the Gerasenes',
    certainty: 'Approximate route',
    refs: [
      { book: 'MRK', chFrom: 4, chTo: 5 }
    ],
    distance: 9,
    mode: 'Crossing by boat',
    days: 'An evening crossing',
    modern: 'Capernaum across the lake to the eastern shore',
    note: 'The eastern landing is often placed near Kursi (Gergesa) on the lake’s steep east bank.',
    sources: [
      'Jesus says, "Let us go across to the other side," and they leave the crowd (Mark 4:35-36).',
      'A great storm rises and he stills it on the way (Mark 4:37-39).',
      'They arrive at the country of the Gerasenes on the other side (Mark 5:1).'
    ],
    points: [
      { ancient: 'Capernaum', modern: 'Kfar Nahum, Sea of Galilee', x: 15, y: 15, lat: 32.88, lon: 35.575 },
      { ancient: 'Out on the lake', modern: 'Sea of Galilee', x: 48, y: 57, lat: 32.85, lon: 35.61 },
      { ancient: 'Country of the Gerasenes', modern: 'east shore (Kursi is one proposal)', x: 85, y: 85, lat: 32.83, lon: 35.65 }
    ],
    steps: [
      { label: 'Across to the other side', ref: 'Mark 4:35-36', copy: 'When evening comes, Jesus says, “Let us cross to the other side,” and they set out in the boat.', at: 0 },
      { label: 'Peace, be still', ref: 'Mark 4:37-41', copy: 'A furious storm rises; he rebukes the wind and the sea, and it becomes perfectly calm.', miles: 3, at: 1, by: 'sea' },
      { label: 'Among the tombs', ref: 'Mark 5:1-20', copy: 'On the far shore a man with an unclean spirit runs to meet him, and Jesus sets him free.', miles: 3, at: 2, by: 'sea' }
    ]
  },
  {
    id: 'jesus-caesarea-philippi',
    title: 'Peter\'s Confession',
    subtitle: 'North to the villages of Caesarea Philippi',
    certainty: 'Approximate route',
    refs: [
      { book: 'MAT', chFrom: 16, chTo: 16 }
    ],
    distance: 30,
    mode: 'Walking',
    days: 'A journey of a day or two',
    modern: 'The north shore of Galilee up to the slopes of Hermon',
    note: 'Caesarea Philippi (Banias) lies at the foot of Mount Hermon, near a spring of the Jordan.',
    sources: [
      'Jesus comes into the district of Caesarea Philippi and questions his disciples (Matthew 16:13).',
      'Peter confesses, "You are the Christ, the Son of the living God" (Matthew 16:16).',
      'Mark places the conversation on the way to the villages of Caesarea Philippi (Mark 8:27).'
    ],
    points: [
      { ancient: 'Bethsaida', modern: 'Et-Tell, north of the lake', x: 45, y: 84, lat: 32.91, lon: 35.63 },
      { ancient: 'Caesarea Philippi', modern: 'Banias, Golan', x: 55, y: 16, lat: 33.25, lon: 35.69 }
    ],
    steps: [
      { label: 'Who do you say I am?', ref: 'Matthew 16:13-15', copy: 'On the way north Jesus asks the disciples who people say he is.', miles: 25, at: 1 },
      { label: 'Peter\'s confession', ref: 'Matthew 16:16', copy: 'Peter declares him the Christ, the Son of the living God.', miles: 0, at: 1 },
      { label: 'On this rock', ref: 'Matthew 16:18', copy: 'Jesus promises to build his church, and the gates of hell will not prevail.', miles: 5, at: 1 }
    ]
  },
  {
    id: 'jesus-triumphal-entry',
    title: 'The Triumphal Entry',
    subtitle: 'Up from Jericho through Bethany into Jerusalem',
    certainty: 'Well attested',
    refs: [
      { book: 'LUK', chFrom: 19, chTo: 19 }
    ],
    distance: 18,
    mode: 'Walking, then riding a colt',
    days: 'The final approach to Jerusalem',
    modern: 'Jericho climbing the desert road to Jerusalem',
    note: 'The Jericho-to-Jerusalem ascent and Bethany/Bethphage on the Mount of Olives are securely located.',
    sources: [
      'Jesus passes through Jericho and heals Zacchaeus on the way up (Luke 19:1-10).',
      'He approaches Bethphage and Bethany at the Mount of Olives and sends for a colt (Luke 19:28-30).',
      'He descends the Mount of Olives and enters Jerusalem to shouts of praise (Luke 19:37-40).'
    ],
    points: [
      { ancient: 'Jericho', modern: 'Jericho, West Bank', x: 84, y: 30.5, lat: 31.87, lon: 35.44 },
      { ancient: 'Bethany', modern: 'Al-Eizariya', x: 24.3, y: 69.5, lat: 31.77, lon: 35.26 },
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 16, y: 65.6, lat: 31.78, lon: 35.235 }
    ],
    steps: [
      { label: 'Through Jericho', ref: 'Luke 19:1-5', copy: 'Zacchaeus climbs a sycamore, and Jesus calls him down to host him.', miles: 14, at: 0 },
      { label: 'The colt at Bethphage', ref: 'Luke 19:29-35', copy: 'Disciples bring a colt; they set Jesus on it for the descent.', miles: 3, at: 1 },
      { label: 'Down the Mount of Olives', ref: 'Luke 19:37-38', copy: 'The crowd praises God, crying, "Blessed is the King who comes!"', miles: 1, at: 2 }
    ]
  },
  {
    id: 'peter-john-samaria',
    title: 'Peter and John to Samaria',
    subtitle: 'From Jerusalem to confirm the new believers in Samaria',
    certainty: 'Approximate route',
    refs: [
      { book: 'ACT', chFrom: 8, chTo: 8 }
    ],
    distance: 40,
    mode: 'Walking',
    days: 'A journey of two to three days',
    modern: 'Jerusalem north through the hills to Samaria',
    note: 'The city of Samaria (Sebaste) is securely located in the central hill country.',
    sources: [
      'Philip preaches Christ in a city of Samaria, and many believe (Acts 8:5-8).',
      'The apostles send Peter and John down from Jerusalem (Acts 8:14).',
      'They lay hands on the believers, who receive the Holy Spirit (Acts 8:15-17).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 52.3, y: 84, lat: 31.78, lon: 35.23 },
      { ancient: 'Samaria', modern: 'Sebastia, West Bank', x: 47.7, y: 16, lat: 32.28, lon: 35.19 }
    ],
    steps: [
      { label: 'Sent from Jerusalem', ref: 'Acts 8:14', copy: 'Hearing that Samaria has received the word of God, the apostles send Peter and John.', miles: 35, at: 1 },
      { label: 'Prayer for the Spirit', ref: 'Acts 8:15-17', copy: 'They pray and lay hands on the believers, who receive the Holy Spirit.', at: 1 },
      { label: 'Preaching on the way back', ref: 'Acts 8:25', copy: 'They return to Jerusalem, preaching the gospel in many Samaritan villages.', miles: 35, at: 0 }
    ]
  },
  {
    id: 'barnabas-saul-antioch',
    title: 'Barnabas Brings Saul to Antioch',
    subtitle: 'From Tarsus to teach the new church at Antioch',
    certainty: 'Approximate route',
    refs: [
      { book: 'ACT', chFrom: 11, chTo: 11 }
    ],
    distance: 90,
    mode: 'Walking the coastal road',
    days: 'Several days of travel',
    modern: 'Tarsus along the coast to Antioch on the Orontes',
    note: 'Tarsus and Syrian Antioch are securely located; the road ran around the gulf of Issus.',
    sources: [
      'Barnabas goes to Tarsus to look for Saul (Acts 11:25).',
      'He brings him to Antioch, where they teach the church for a year (Acts 11:26).',
      'There the disciples are first called Christians (Acts 11:26).'
    ],
    points: [
      { ancient: 'Antioch', modern: 'Antakya, Turkey', x: 85, y: 85, lat: 36.2, lon: 36.16 },
      { ancient: 'Tarsus', modern: 'Tarsus, Turkey', x: 15, y: 15, lat: 36.92, lon: 34.9 }
    ],
    steps: [
      { label: 'Searching in Tarsus', ref: 'Acts 11:25', copy: 'Barnabas goes to Tarsus to look for Saul.', miles: 80, at: 1 },
      { label: 'A year of teaching', ref: 'Acts 11:26', copy: 'He brings him back to Antioch, and for a whole year they meet with the church and teach many people.', miles: 80, at: 0 },
      { label: 'Called Christians', ref: 'Acts 11:26', copy: 'In Antioch the disciples are first called Christians.', at: 0 }
    ]
  },
  {
    id: 'abram-egypt-famine',
    title: 'Abram in Egypt',
    subtitle: 'Down to Egypt in a famine and back to Bethel',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 12, chTo: 13 }
    ],
    distance: 480,
    mode: 'Caravan with flocks',
    days: 'A long sojourn',
    modern: 'The Negev down into Egypt and back to the central hills',
    note: 'The specific place in Egypt is unnamed; the route follows the coastal way to the Nile and back.',
    sources: [
      'A famine drives Abram down to Egypt to sojourn there (Genesis 12:10).',
      'Pharaoh takes Sarai, is plagued, and sends Abram away (Genesis 12:15-20).',
      'Abram returns by stages to Bethel, where he had first built an altar (Genesis 13:3-4).'
    ],
    points: [
      { ancient: 'The Negev', modern: 'Negev, Israel', x: 77.6, y: 51.3, lat: 30.95, lon: 34.85 },
      { ancient: 'Egypt', modern: 'Lower Egypt / Nile', x: 16, y: 68.5, lat: 30.1, lon: 31.3 },
      { ancient: 'Bethel', modern: 'Beitin, West Bank', x: 84, y: 31.5, lat: 31.93, lon: 35.22 }
    ],
    steps: [
      { label: 'Down to Egypt', ref: 'Genesis 12:10', copy: 'A severe famine drives Abram down to Egypt to live there for a while.', miles: 200, at: 1 },
      { label: 'Sarai taken', ref: 'Genesis 12:14-16', copy: 'Sarai is taken into Pharaoh\'s house, and Abram is treated well for her sake.', at: 1 },
      { label: 'Sent away', ref: 'Genesis 12:17-20', copy: 'After the Lord strikes Pharaoh\'s house with plagues, Pharaoh sends Abram away with all he has.', at: 1 },
      { label: 'Up into the Negev', ref: 'Genesis 13:1-2', copy: 'Abram goes up out of Egypt into the Negev, very rich in livestock, silver and gold.', miles: 200, at: 0 },
      { label: 'Back to Bethel', ref: 'Genesis 13:3-4', copy: 'He returns to the place between Bethel and Ai where he first built an altar, and calls on the Lord.', miles: 80, at: 2 }
    ]
  },
  {
    id: 'isaac-gerar',
    title: 'Isaac in Gerar',
    subtitle: 'A famine sojourn among the Philistines and the wells of strife',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 26, chTo: 26 }
    ],
    distance: 35,
    mode: 'Herding on foot',
    days: 'A season of sojourn',
    modern: 'The western Negev around Gerar back to Beersheba',
    note: 'Gerar is placed in the western Negev; the contested wells are not all precisely located.',
    sources: [
      'In a famine Isaac goes to Abimelech, king of the Philistines, at Gerar (Genesis 26:1).',
      'He sows and reaps a hundredfold, and the Philistines envy him (Genesis 26:12-14).',
      'After the wells of strife he digs Rehoboth and goes up to Beersheba (Genesis 26:22-23).'
    ],
    points: [
      { ancient: 'Gerar', modern: 'Tel Haror area, Israel', x: 34, y: 15, lat: 31.4, lon: 34.58 },
      { ancient: 'Rehoboth', modern: 'western Negev wells (site debated)', x: 15, y: 85, lat: 31.15, lon: 34.5 },
      { ancient: 'Beersheba', modern: 'Beersheba, Israel', x: 85, y: 57, lat: 31.25, lon: 34.79 }
    ],
    steps: [
      { label: 'Told to stay', ref: 'Genesis 26:1-6', copy: 'In a famine the Lord tells Isaac not to go down to Egypt but to stay in the land, so he settles in Gerar.', at: 0 },
      { label: 'A hundredfold harvest', ref: 'Genesis 26:12-14', copy: 'Isaac sows and reaps a hundredfold that year, and the Lord blesses him.', at: 0 },
      { label: 'Room at last', ref: 'Genesis 26:17-22', copy: 'After quarrels over two wells, he digs Rehoboth: “At last the LORD has made room for us.”', miles: 16, at: 1 },
      { label: 'Up to Beersheba', ref: 'Genesis 26:23-25', copy: 'He goes up to Beersheba, where the Lord appears to him, and he builds an altar.', miles: 20, at: 2 }
    ]
  },
  {
    id: 'jacob-peniel',
    title: 'Jacob Wrestles at Peniel',
    subtitle: 'From Mahanaim across the Jabbok to meet Esau and on to Shechem',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 32, chTo: 33 }
    ],
    distance: 45,
    mode: 'Traveling with family and flocks',
    days: 'A few tense days',
    modern: 'The Gilead highlands across the Jabbok into the central hills',
    note: 'Peniel and Succoth lie along the Jabbok; the precise tells are debated.',
    sources: [
      'Angels meet Jacob at Mahanaim as he returns (Genesis 32:1-2).',
      'He wrestles till daybreak and names the place Peniel (Genesis 32:24-30).',
      'After meeting Esau he moves to Succoth and then to Shechem (Genesis 33:17-18).'
    ],
    points: [
      { ancient: 'Mahanaim', modern: 'Gilead, Jordan', x: 81, y: 62, lat: 32.19, lon: 35.66 },
      { ancient: 'Peniel (Jabbok)', modern: 'Tulul edh-Dhahab, on the Jabbok (likely)', x: 85, y: 85, lat: 32.18, lon: 35.68 },
      { ancient: 'Succoth', modern: 'Tell Deir Alla, Jordan valley', x: 74, y: 38, lat: 32.2, lon: 35.62 },
      { ancient: 'Shechem', modern: 'Nablus, West Bank', x: 16, y: 40, lat: 32.21, lon: 35.28 }
    ],
    steps: [
      { label: 'The camp of God', ref: 'Genesis 32:1-2', copy: 'The angels of God meet him. “This is the camp of God,” he says, and names the place Mahanaim.', at: 0 },
      { label: 'Wrestling till dawn', ref: 'Genesis 32:22-31', copy: 'By the Jabbok a man wrestles with Jacob until daybreak and renames him Israel.', miles: 2, at: 1 },
      { label: 'Face to face with Esau', ref: 'Genesis 33:1-4', copy: 'Esau runs to meet him, embraces him, and they weep.', at: 1 },
      { label: 'Succoth', ref: 'Genesis 33:17', copy: 'Jacob builds a house for himself and shelters for his livestock.', miles: 4, at: 2 },
      { label: 'On to Shechem', ref: 'Genesis 33:18-20', copy: 'He comes safely to the city of Shechem and sets up an altar.', miles: 25, at: 3 }
    ]
  },
  {
    id: 'moses-return-egypt',
    title: 'Moses Returns to Egypt',
    subtitle: 'From Midian back to Egypt to confront Pharaoh',
    certainty: 'Approximate route',
    refs: [
      { book: 'EXO', chFrom: 4, chTo: 4 }
    ],
    distance: 280,
    mode: 'Traveling with family on a donkey',
    days: 'Many days across the wilderness',
    modern: 'Northwest Arabia across Sinai to the Nile Delta',
    note: 'Midian and the mountain of God are both debated; they are shown at their traditional places.',
    sources: [
      'Moses asks Jethro’s leave and returns to Egypt (Exodus 4:18).',
      'He sets his wife and sons on a donkey and carries the staff of God (Exodus 4:20).',
      'Aaron meets him at the mountain of God, and together they go to the elders (Exodus 4:27-29).'
    ],
    points: [
      { ancient: 'Midian', modern: 'northwest Arabia', x: 85, y: 85, lat: 28.4, lon: 35.3 },
      { ancient: 'The mountain of God', modern: 'traditionally Jebel Musa (site debated)', x: 58, y: 81, lat: 28.54, lon: 33.97 },
      { ancient: 'Egypt', modern: 'eastern Nile Delta', x: 15, y: 15, lat: 30.8, lon: 31.9 }
    ],
    steps: [
      { label: 'Leave to go', ref: 'Exodus 4:18', copy: 'Jethro sends Moses off in peace to return to his people.', at: 0 },
      { label: 'The staff of God', ref: 'Exodus 4:20', copy: 'Moses sets out for Egypt with his wife and sons, the staff of God in his hand.', at: 0 },
      { label: 'Aaron at the mountain', ref: 'Exodus 4:27-28', copy: 'Sent by the Lord, Aaron meets him at the mountain of God and kisses him.', miles: 90, at: 1 },
      { label: 'Before the elders', ref: 'Exodus 4:29-31', copy: 'They gather Israel\'s elders, who believe and bow down to worship.', miles: 250, at: 2 }
    ]
  },
  {
    id: 'saul-donkeys-samuel',
    title: 'Saul Seeks the Donkeys',
    subtitle: 'An errand through Ephraim that ends with an anointing',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 9, chTo: 10 }
    ],
    distance: 35,
    mode: 'Searching on foot',
    days: 'About three days',
    modern: 'The Benjamin plateau north into the hills of Ephraim',
    note: 'The text names the regions Saul searched and \'the land of Zuph\' but not Samuel\'s city. Ramah, Samuel\'s home (1 Samuel 7:17), is the usual guess.',
    sources: [
      'Saul searches for his father’s lost donkeys through the hill country of Ephraim (1 Samuel 9:3-4).',
      'A servant suggests asking the man of God in the city (1 Samuel 9:6).',
      'Samuel meets Saul, hosts him, and the next day anoints him (1 Samuel 9:17-19; 10:1).'
    ],
    points: [
      { ancient: 'Gibeah', modern: 'Tell el-Ful area', x: 85, y: 85, lat: 31.82, lon: 35.23 },
      { ancient: 'Hill country of Ephraim', modern: 'central highlands', x: 15, y: 15, lat: 32.1, lon: 35.18 },
      { ancient: 'Land of Zuph', modern: 'Er-Ram area, if Samuel\'s city was Ramah', x: 43, y: 72, lat: 31.87, lon: 35.2 }
    ],
    steps: [
      { label: 'The lost donkeys', ref: '1 Samuel 9:3-4', copy: 'Saul and a servant pass through Ephraim, Shalishah, Shaalim and Benjamin but find nothing.', miles: 20, at: 1 },
      { label: 'The man of God', ref: '1 Samuel 9:5-10', copy: 'In the land of Zuph, the servant suggests they ask the seer in the town.', miles: 15, at: 2 },
      { label: 'Samuel\'s welcome', ref: '1 Samuel 9:15-24', copy: 'The Lord tells Samuel this is the man to lead Israel, and Samuel seats Saul at the head of the guests.', at: 2 },
      { label: 'The anointing', ref: '1 Samuel 10:1', copy: 'Samuel pours oil on Saul\'s head and kisses him.', at: 2 },
      { label: 'Home to Gibeah', ref: '1 Samuel 10:9-10, 26', copy: 'God gives him a new heart, and Saul goes home to Gibeah with men whose hearts God had touched.', miles: 4, at: 0 }
    ]
  },
  {
    id: 'david-ziklag',
    title: 'David Recovers at Ziklag',
    subtitle: 'A raid pursued from Ziklag to the brook Besor',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 30, chTo: 30 }
    ],
    distance: 40,
    mode: 'Hard pursuit',
    days: 'A three-day chase',
    modern: 'The western Negev toward the Besor ravine',
    note: 'Ziklag and the brook Besor are placed in the western Negev; the raiders’ camp is approximate.',
    sources: [
      'Amalekites burn Ziklag and carry off the families (1 Samuel 30:1-3).',
      'Two hundred men are too faint to cross the brook Besor (1 Samuel 30:9-10).',
      'David strikes the raiders and recovers all that was taken (1 Samuel 30:18-19).'
    ],
    points: [
      { ancient: 'Ziklag', modern: 'Western Negev', x: 84, y: 19, lat: 31.3, lon: 34.62 },
      { ancient: 'Brook Besor', modern: 'Nahal Besor', x: 47.9, y: 38.8, lat: 31.22, lon: 34.45 },
      { ancient: 'Amalekite camp', modern: 'Negev toward Shur', x: 16, y: 81, lat: 31.05, lon: 34.3 }
    ],
    steps: [
      { label: 'Ziklag in ashes', ref: '1 Samuel 30:1-6', copy: 'Amalekites have burned the town and taken the families. David and his men weep until they have no strength left.', at: 0 },
      { label: 'Left at the brook', ref: '1 Samuel 30:9-10', copy: 'Two hundred stay behind, too exhausted to cross the Besor.', miles: 12, at: 1 },
      { label: 'All recovered', ref: '1 Samuel 30:16-19', copy: 'David strikes the raiders and recovers everything; nothing is missing, small or great.', miles: 20, at: 2 },
      { label: 'Shared alike', ref: '1 Samuel 30:21-25', copy: 'Back at the brook, David rules that those who stayed with the supplies share equally with those who fought.', miles: 20, at: 1 },
      { label: 'Gifts to Judah', ref: '1 Samuel 30:26', copy: 'Back in Ziklag, he sends part of the plunder to the elders of Judah.', miles: 12, at: 0 }
    ]
  },
  {
    id: 'solomon-gibeon',
    title: 'Solomon Asks for Wisdom',
    subtitle: 'Up to the great high place at Gibeon and back',
    certainty: 'Well attested',
    refs: [
      { book: '1KI', chFrom: 3, chTo: 3 }
    ],
    distance: 12,
    mode: 'Royal procession',
    days: 'A short journey to sacrifice',
    modern: 'Jerusalem out to Gibeon and back',
    note: 'Gibeon (el-Jib) is securely located a few miles northwest of Jerusalem.',
    sources: [
      'Solomon goes to Gibeon, the great high place, to sacrifice (1 Kings 3:4).',
      'The Lord appears to him there in a dream by night (1 Kings 3:5).',
      'He returns to Jerusalem and stands before the ark (1 Kings 3:15).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 70.6, y: 84, lat: 31.78, lon: 35.23 },
      { ancient: 'Gibeon', modern: 'El-Jib, West Bank', x: 29.4, y: 16, lat: 31.85, lon: 35.18 }
    ],
    steps: [
      { label: 'To the high place', ref: '1 Kings 3:4', copy: 'Solomon offers a thousand burnt offerings at Gibeon.', miles: 6, at: 1 },
      { label: 'A dream at night', ref: '1 Kings 3:5', copy: 'God says, “Ask, and I will give it to you!”', at: 1 },
      { label: 'A listening heart', ref: '1 Kings 3:9', copy: 'Solomon asks for an understanding heart to judge the people and discern between good and evil.', at: 1 },
      { label: 'Back before the ark', ref: '1 Kings 3:15', copy: 'He returns to Jerusalem and offers offerings before the ark.', miles: 6, at: 0 }
    ]
  },
  {
    id: 'elijah-carmel-jezreel',
    title: 'Elijah Outruns the Rain',
    subtitle: 'From the top of Carmel ahead of Ahab’s chariot to Jezreel',
    certainty: 'Approximate route',
    refs: [
      { book: '1KI', chFrom: 18, chTo: 18 }
    ],
    distance: 17,
    mode: 'Running on foot',
    days: 'A single afternoon',
    modern: 'Mount Carmel across the Jezreel valley to Jezreel',
    note: 'Mount Carmel and Jezreel are securely located; the running route crosses the valley.',
    sources: [
      'Elijah bows to the ground at the top of Carmel and prays for rain (1 Kings 18:42).',
      'A cloud the size of a hand rises from the sea (1 Kings 18:44).',
      'The hand of the Lord empowers Elijah to outrun Ahab to Jezreel (1 Kings 18:46).'
    ],
    points: [
      { ancient: 'Mount Carmel', modern: 'Mount Carmel, Israel', x: 16, y: 25.5, lat: 32.73, lon: 35.05 },
      { ancient: 'Jezreel', modern: 'Tel Yizre’el', x: 84, y: 74.5, lat: 32.56, lon: 35.33 }
    ],
    steps: [
      { label: 'Praying for rain', ref: '1 Kings 18:42', copy: 'Elijah crouches with his face between his knees.', at: 0 },
      { label: 'A cloud like a hand', ref: '1 Kings 18:43-44', copy: 'The seventh time, his servant sees a cloud as small as a man\'s hand rising from the sea.', at: 0 },
      { label: 'The sky goes black', ref: '1 Kings 18:45', copy: 'Heavy rain comes, and Ahab rides off to Jezreel.', at: 0 },
      { label: 'Outrunning the chariot', ref: '1 Kings 18:46', copy: 'The hand of the Lord is on Elijah, and he runs ahead of Ahab all the way to Jezreel.', miles: 17, at: 1 }
    ]
  },
  {
    id: 'rehoboam-shechem',
    title: 'The Kingdom Divides',
    subtitle: 'Rehoboam goes up to Shechem and Israel breaks away',
    certainty: 'Well attested',
    refs: [
      { book: '1KI', chFrom: 12, chTo: 12 }
    ],
    distance: 30,
    mode: 'Royal journey',
    days: 'A few days',
    modern: 'Jerusalem north to Shechem',
    note: 'Jerusalem and Shechem are securely located on the central ridge route.',
    sources: [
      'All Israel comes to Shechem to make Rehoboam king (1 Kings 12:1).',
      'They ask him to lighten the heavy yoke of his father (1 Kings 12:4).',
      'When he answers harshly, Israel departs to their tents (1 Kings 12:16).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 46.6, y: 84, lat: 31.78, lon: 35.23 },
      { ancient: 'Shechem', modern: 'Nablus, West Bank', x: 53.4, y: 16, lat: 32.21, lon: 35.28 }
    ],
    steps: [
      { label: 'Up to Shechem', ref: '1 Kings 12:1', copy: 'Rehoboam goes to Shechem, where all Israel has gathered to make him king.', miles: 32, at: 1 },
      { label: 'Lighten the yoke', ref: '1 Kings 12:3-5', copy: 'The people ask him to ease the heavy yoke Solomon put on them.', at: 1 },
      { label: 'A harsher answer', ref: '1 Kings 12:12-14', copy: 'Ignoring the elders, he threatens to make their yoke heavier still.', at: 1 },
      { label: 'To your tents', ref: '1 Kings 12:16', copy: '“To your tents, O Israel!” Israel rejects the house of David.', at: 1 },
      { label: 'Fleeing home', ref: '1 Kings 12:18-20', copy: 'Israel stones his officer Adoram, and Rehoboam escapes by chariot to Jerusalem.', miles: 32, at: 0 }
    ]
  },
  {
    id: 'josiah-megiddo',
    title: 'Josiah at Megiddo',
    subtitle: 'Out to meet Pharaoh Neco at the pass of Megiddo',
    certainty: 'Approximate route',
    refs: [
      { book: '2KI', chFrom: 23, chTo: 23 }
    ],
    distance: 55,
    mode: 'Army on the march',
    days: 'A few days north',
    modern: 'Jerusalem up the central route to the Megiddo pass',
    note: '2 Kings says Neco killed Josiah at Megiddo. 2 Chronicles 35:23-24 adds that archers wounded him there and he died after being brought to Jerusalem.',
    sources: [
      'Pharaoh Neco marches up; Josiah goes out to meet him (2 Kings 23:29).',
      'Neco kills Josiah at Megiddo when they meet (2 Kings 23:29).',
      'His servants carry him dead in a chariot to Jerusalem (2 Kings 23:30).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 51.8, y: 84, lat: 31.78, lon: 35.23 },
      { ancient: 'Megiddo', modern: 'Tel Megiddo, Israel', x: 48.2, y: 16, lat: 32.58, lon: 35.18 }
    ],
    steps: [
      { label: 'Out to meet Neco', ref: '2 Kings 23:29', copy: 'Josiah marches north to confront Pharaoh at Megiddo.', miles: 50, at: 1 },
      { label: 'Killed at the pass', ref: '2 Kings 23:29', copy: 'Neco kills him as soon as they meet at Megiddo.', miles: 0, at: 1 },
      { label: 'Carried home', ref: '2 Kings 23:30', copy: 'His servants bring his body in a chariot back to Jerusalem.', miles: 50, at: 0 }
    ]
  },
  {
    id: 'ezra-return',
    title: 'Ezra Returns from Babylon',
    subtitle: 'Up from Babylon with the exiles to Jerusalem',
    certainty: 'Approximate route',
    refs: [
      { book: 'EZR', chFrom: 7, chTo: 8 }
    ],
    distance: 900,
    mode: 'Caravan of returning exiles',
    days: 'About four months (Ezra 7:9)',
    modern: 'Iraq up the Fertile Crescent to Jerusalem',
    note: 'The caravan followed the watered arc of the Fertile Crescent rather than the direct desert.',
    sources: [
      'Ezra sets out from Babylon on the first day of the first month (Ezra 7:9).',
      'He proclaims a fast at the river Ahava to seek a safe journey (Ezra 8:21).',
      'They come to Jerusalem in the fifth month, the good hand of God upon them (Ezra 7:9; 8:32).'
    ],
    points: [
      { ancient: 'Babylon', modern: 'Hillah, Iraq', x: 84, y: 49.1, lat: 32.54, lon: 44.42 },
      { ancient: 'River Ahava', modern: 'Canal near Babylon', x: 80.2, y: 44.2, lat: 33.1, lon: 43.9 },
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 16, y: 55.8, lat: 31.78, lon: 35.23 }
    ],
    steps: [
      { label: 'Out of Babylon', ref: 'Ezra 7:6-9', copy: 'On the first day of the first month, Ezra begins the journey up from Babylon.', at: 0 },
      { label: 'A fast at Ahava', ref: 'Ezra 8:15-23', copy: 'Camped by the Ahava canal, Ezra calls a fast to ask God for a safe journey, ashamed to ask the king for soldiers.', miles: 60, at: 1 },
      { label: 'Protected on the road', ref: 'Ezra 8:31-32', copy: 'God\'s hand keeps them from enemies and ambushes along the way, and they reach Jerusalem and rest three days.', miles: 900, at: 2 },
      { label: 'Treasure delivered', ref: 'Ezra 8:33-35', copy: 'The silver, gold and vessels are weighed out in the house of God, and the returned exiles offer burnt offerings.', at: 2 }
    ]
  },
  {
    id: 'jesus-nazareth-rejected',
    title: 'Rejected at Nazareth',
    subtitle: 'From his hometown synagogue down to Capernaum',
    certainty: 'Approximate route',
    refs: [
      { book: 'LUK', chFrom: 4, chTo: 4 }
    ],
    distance: 20,
    mode: 'Walking',
    days: 'A short journey',
    modern: 'Nazareth in the hills down to Capernaum on the lake',
    note: 'Nazareth sits on a hill; Capernaum is on the lakeshore, so the trip is literally "down."',
    sources: [
      'Jesus comes to Nazareth and reads in the synagogue on the Sabbath (Luke 4:16).',
      'The crowd is enraged and drives him to the brow of the hill (Luke 4:28-29).',
      'He goes down to Capernaum and teaches there (Luke 4:31).'
    ],
    points: [
      { ancient: 'Nazareth', modern: 'Nazareth, Israel', x: 16, y: 76.5, lat: 32.7, lon: 35.3 },
      { ancient: 'Capernaum', modern: 'Capernaum, Sea of Galilee', x: 84, y: 23.5, lat: 32.88, lon: 35.575 }
    ],
    steps: [
      { label: 'Reading the scroll', ref: 'Luke 4:16-19', copy: 'Jesus reads from Isaiah about good news to the poor.', miles: 0, at: 0 },
      { label: 'Fulfilled today', ref: 'Luke 4:21', copy: 'He says the Scripture is fulfilled in their hearing.', miles: 0, at: 0 },
      { label: 'Driven to the cliff', ref: 'Luke 4:29', copy: 'They take him to the brow of the hill to throw him down.', miles: 0, at: 0 },
      { label: 'Down to Capernaum', ref: 'Luke 4:31', copy: 'He goes down to Capernaum and teaches on the Sabbath.', miles: 20, at: 1 }
    ]
  },
  {
    id: 'jesus-feeding-5000',
    title: 'Feeding the Five Thousand',
    subtitle: 'Across the lake to a solitary place and back over the water',
    certainty: 'Approximate route',
    refs: [
      { book: 'MRK', chFrom: 6, chTo: 6 }
    ],
    distance: 12,
    mode: 'By boat and on foot',
    days: 'A single long day and night',
    modern: 'The north end of the Sea of Galilee',
    note: 'The solitary place is placed on the quiet northeast shore; the landing is at Gennesaret.',
    sources: [
      'They withdraw by boat to a solitary place to rest (Mark 6:31-32).',
      'Five loaves and two fish feed the five thousand (Mark 6:41-44).',
      'In the night Jesus walks on the sea and they land at Gennesaret (Mark 6:48, 53).'
    ],
    points: [
      { ancient: 'Capernaum', modern: 'Kfar Nahum, Sea of Galilee', x: 50, y: 41, lat: 32.88, lon: 35.575 },
      { ancient: 'A solitary place', modern: 'northeast shore near Bethsaida', x: 85, y: 15, lat: 32.91, lon: 35.63 },
      { ancient: 'Gennesaret', modern: 'Ginosar plain', x: 15, y: 85, lat: 32.83, lon: 35.52 },
      { ancient: 'Out on the lake', modern: 'Sea of Galilee', x: 60, y: 59, lat: 32.86, lon: 35.59 }
    ],
    steps: [
      { label: 'Away to rest', ref: 'Mark 6:31-32', copy: 'So many are coming and going that they leave by boat for a quiet place.', miles: 4, at: 1, by: 'sea' },
      { label: 'Loaves and fish', ref: 'Mark 6:41-44', copy: 'He blesses five loaves and two fish; all eat and are satisfied, and twelve baskets are left over.', at: 1 },
      { label: 'Walking on the sea', ref: 'Mark 6:45-52', copy: 'In the fourth watch of the night he comes to them walking on the water, and the wind dies down.', miles: 3, at: 3, by: 'sea' },
      { label: 'Landing at Gennesaret', ref: 'Mark 6:53-56', copy: 'They land at Gennesaret, and people bring the sick to him wherever he goes.', miles: 3, at: 2, by: 'sea' }
    ]
  },
  {
    id: 'jesus-decapolis-4000',
    title: 'Feeding the Four Thousand',
    subtitle: 'From Sidon through the Decapolis to the Sea of Galilee',
    certainty: 'Approximate route',
    refs: [
      { book: 'MRK', chFrom: 7, chTo: 8 }
    ],
    distance: 70,
    mode: 'Walking',
    days: 'Several days, then three with the crowd',
    modern: 'The Phoenician coast around to the eastern shore of Galilee',
    note: 'Mark traces a wide circuit from Sidon through the Decapolis; Dalmanutha’s exact site is unknown.',
    sources: [
      'Jesus returns from Tyre through Sidon to the Sea of Galilee, in the Decapolis (Mark 7:31).',
      'He heals a deaf man, saying "Ephphatha" (Mark 7:34).',
      'Seven loaves feed four thousand, then he crosses to Dalmanutha (Mark 8:6-10).'
    ],
    points: [
      { ancient: 'Sidon', modern: 'Saida, Lebanon', x: 35.8, y: 16, lat: 33.56, lon: 35.37 },
      { ancient: 'Decapolis', modern: 'East of the Sea of Galilee', x: 64.2, y: 84, lat: 32.6, lon: 35.85 },
      { ancient: 'Dalmanutha', modern: 'Western Sea of Galilee', x: 44.7, y: 69.8, lat: 32.8, lon: 35.52 }
    ],
    steps: [
      { label: 'Through the Decapolis', ref: 'Mark 7:31', copy: 'He travels from Tyre by way of Sidon to the Sea of Galilee.', miles: 45, at: 1 },
      { label: 'Ephphatha', ref: 'Mark 7:34-35', copy: 'He looks up, sighs, and says "Be opened," and the man hears.', miles: 0, at: 1 },
      { label: 'Seven loaves', ref: 'Mark 8:6-8', copy: 'Four thousand eat from seven loaves and a few fish.', miles: 20, at: 1 },
      { label: 'Over to Dalmanutha', ref: 'Mark 8:10', copy: 'He gets into the boat and goes to the district of Dalmanutha.', miles: 5, at: 2, by: 'sea' }
    ]
  },
  {
    id: 'jesus-bethany-lazarus',
    title: 'The Raising of Lazarus',
    subtitle: 'From beyond the Jordan back to Bethany near Jerusalem',
    certainty: 'Approximate route',
    refs: [
      { book: 'JHN', chFrom: 11, chTo: 11 }
    ],
    distance: 20,
    mode: 'Walking',
    days: 'A few days’ delay, then the journey',
    modern: 'The lower Jordan up to Bethany on the Mount of Olives',
    note: 'Bethany beyond the Jordan and Bethany near Jerusalem are two different places about a day apart.',
    sources: [
      'Jesus is beyond the Jordan where John had baptized (John 10:40).',
      'He decides to go back into Judea despite the danger (John 11:7-8).',
      'He arrives to find Lazarus four days in the tomb and raises him (John 11:17, 43-44).'
    ],
    points: [
      { ancient: 'Beyond the Jordan', modern: 'Lower Jordan (Bethany beyond)', x: 84, y: 40.3, lat: 31.84, lon: 35.55 },
      { ancient: 'Bethany', modern: 'Al-Eizariya, West Bank', x: 16, y: 59.7, lat: 31.77, lon: 35.26 }
    ],
    steps: [
      { label: 'Beyond the Jordan', ref: 'John 10:40-42', copy: 'Many come to him there and believe.', miles: 0, at: 0 },
      { label: 'Back to Judea', ref: 'John 11:7', copy: 'He tells the disciples, "Let us go to Judea again."', miles: 18, at: 1 },
      { label: 'Four days in the tomb', ref: 'John 11:17', copy: 'He arrives to find Lazarus already buried four days.', miles: 0, at: 1 },
      { label: 'Lazarus, come out', ref: 'John 11:43-44', copy: 'He calls in a loud voice and the dead man comes out.', miles: 0, at: 1 }
    ]
  },
  {
    id: 'paul-macedonian-call',
    title: 'The Call to Macedonia',
    subtitle: 'From Troas across the sea to Philippi',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 16, chTo: 16 }
    ],
    distance: 150,
    mode: 'Sailing and walking',
    days: 'A few days by sea',
    modern: 'Northwest Turkey across the north Aegean into Greece',
    note: 'Luke’s "we" begins here; the sea route by Samothrace to Neapolis is precisely given.',
    sources: [
      'A vision of a man of Macedonia calls Paul over to help (Acts 16:9).',
      'They sail from Troas straight to Samothrace and then Neapolis (Acts 16:11).',
      'They go on to Philippi, a leading city of the district (Acts 16:12).'
    ],
    points: [
      { ancient: 'Troas', modern: 'Dalyan, Turkey', x: 84, y: 80.1, lat: 39.75, lon: 26.16 },
      { ancient: 'Samothrace', modern: 'Samothraki, Greece', x: 61.1, y: 45.2, lat: 40.48, lon: 25.53 },
      { ancient: 'Neapolis', modern: 'Kavala, Greece', x: 20.4, y: 23.3, lat: 40.94, lon: 24.41 },
      { ancient: 'Philippi', modern: 'Filippoi, Greece', x: 16, y: 19.9, lat: 41.01, lon: 24.29 }
    ],
    steps: [
      { label: 'The Macedonian vision', ref: 'Acts 16:9-10', copy: 'In a night vision a man of Macedonia begs Paul, “Come over to Macedonia and help us.”', at: 0 },
      { label: 'Samothrace', ref: 'Acts 16:11', copy: 'They sail straight across to Samothrace.', miles: 70, at: 1, by: 'sea' },
      { label: 'Neapolis', ref: 'Acts 16:11', copy: 'The next day they reach Neapolis.', miles: 60, at: 2, by: 'sea' },
      { label: 'On to Philippi', ref: 'Acts 16:12', copy: 'They go on to Philippi, a leading city of Macedonia, and stay there several days.', miles: 10, at: 3 },
      { label: 'Lydia believes', ref: 'Acts 16:13-15', copy: 'By the river, the Lord opens Lydia\'s heart, and she and her household are baptized.', at: 3 }
    ]
  },
  {
    id: 'paul-athens-areopagus',
    title: 'Paul at the Areopagus',
    subtitle: 'From Berea down to Athens and on to Corinth',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 17, chTo: 18 }
    ],
    distance: 300,
    mode: 'Sailing and walking',
    days: 'Several days',
    modern: 'Northern Greece down to Athens and Corinth',
    note: 'Berea, Athens, and Corinth are securely located; Paul travels partly by sea to Athens.',
    sources: [
      'The brothers send Paul away to Berea by night (Acts 17:10).',
      'Those who escort Paul bring him as far as Athens (Acts 17:15).',
      'He reasons in the Areopagus, then goes to Corinth (Acts 17:22; 18:1).'
    ],
    points: [
      { ancient: 'Berea', modern: 'Veria, Greece', x: 34.4, y: 16, lat: 40.52, lon: 22.2 },
      { ancient: 'Athens', modern: 'Athens, Greece', x: 65.6, y: 82.9, lat: 37.98, lon: 23.73 },
      { ancient: 'Corinth', modern: 'Corinth, Greece', x: 49.3, y: 84, lat: 37.94, lon: 22.93 }
    ],
    steps: [
      { label: 'Away by night', ref: 'Acts 17:10', copy: 'The believers send Paul and Silas off to Berea.', miles: 0, at: 0 },
      { label: 'Brought to Athens', ref: 'Acts 17:15', copy: 'His escorts conduct him all the way to Athens.', miles: 190, at: 1 },
      { label: 'On Mars Hill', ref: 'Acts 17:22-23', copy: 'He stands in the Areopagus and proclaims the unknown God.', miles: 0, at: 1 },
      { label: 'On to Corinth', ref: 'Acts 18:1', copy: 'After this he leaves Athens and goes to Corinth.', miles: 50, at: 2 }
    ]
  },
  {
    id: 'saul-jerusalem-to-tarsus',
    title: 'Saul Sent to Tarsus',
    subtitle: 'From Jerusalem down to Caesarea and home to Tarsus',
    certainty: 'Approximate route',
    refs: [
      { book: 'ACT', chFrom: 9, chTo: 9 }
    ],
    distance: 520,
    mode: 'Walking and sailing',
    days: 'Many days',
    modern: 'Jerusalem to the coast and north to southern Turkey',
    note: 'After his conversion the new believer is sent home to Tarsus for safety.',
    sources: [
      'Saul comes to Jerusalem and tries to join the disciples (Acts 9:26).',
      'When the Hellenists seek to kill him, the brothers act (Acts 9:29).',
      'They bring him down to Caesarea and send him off to Tarsus (Acts 9:30).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 51.9, y: 84, lat: 31.78, lon: 35.23 },
      { ancient: 'Caesarea', modern: 'Caesarea, Israel', x: 48.1, y: 74.5, lat: 32.5, lon: 34.89 },
      { ancient: 'Tarsus', modern: 'Tarsus, Turkey', x: 48.3, y: 16, lat: 36.92, lon: 34.9 }
    ],
    steps: [
      { label: 'Trying to join', ref: 'Acts 9:26-28', copy: 'The disciples are afraid of him until Barnabas brings him to the apostles.', at: 0 },
      { label: 'A plot to kill', ref: 'Acts 9:29', copy: 'He debates with the Hellenists, and they try to kill him.', at: 0 },
      { label: 'Down to Caesarea', ref: 'Acts 9:30', copy: 'The brothers take him down to Caesarea.', miles: 60, at: 1 },
      { label: 'Home to Tarsus', ref: 'Acts 9:30', copy: 'From there they send him off to Tarsus, his home city.', miles: 300, at: 2 }
    ]
  },
  {
    id: 'paul-jerusalem-council',
    title: 'The Jerusalem Council',
    subtitle: 'From Antioch up to the council and back with the letter',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 15, chTo: 15 }
    ],
    distance: 300,
    mode: 'Walking the coastal route',
    days: 'Many days each way',
    modern: 'Antioch down the Levant coast to Jerusalem',
    note: 'Paul and Barnabas pass through Phoenicia and Samaria on the way to the Jerusalem council.',
    sources: [
      'Paul and Barnabas are sent up to Jerusalem about the question (Acts 15:2).',
      'They pass through Phoenicia and Samaria, telling of the conversions (Acts 15:3).',
      'The council writes a letter, and they return to Antioch (Acts 15:30-31).'
    ],
    points: [
      { ancient: 'Antioch', modern: 'Antakya, Turkey', x: 55.9, y: 16, lat: 36.2, lon: 36.16 },
      { ancient: 'Phoenicia', modern: 'Lebanese coast', x: 46.2, y: 57.5, lat: 33.5, lon: 35.4 },
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 44.1, y: 84, lat: 31.78, lon: 35.23 }
    ],
    steps: [
      { label: 'Sent to Jerusalem', ref: 'Acts 15:1-2', copy: 'After sharp debate over circumcision, the church sends Paul and Barnabas to the apostles and elders.', at: 0 },
      { label: 'Through Phoenicia', ref: 'Acts 15:3', copy: 'Passing through Phoenicia and Samaria, they tell of the Gentiles\' conversion, bringing great joy.', miles: 200, at: 1 },
      { label: 'Peter speaks', ref: 'Acts 15:4-21', copy: 'Peter recalls how God gave the Holy Spirit to the Gentiles; James proposes a letter to the churches.', miles: 100, at: 2 },
      { label: 'Back with the letter', ref: 'Acts 15:22-31', copy: 'They carry the council\'s letter to Antioch, and the church rejoices at its encouragement.', miles: 300, at: 0 }
    ]
  },
  {
    id: 'ascension-from-bethany',
    title: 'The Ascension',
    subtitle: 'Out to Bethany on the Mount of Olives and back to the city',
    certainty: 'Well attested',
    refs: [
      { book: 'LUK', chFrom: 24, chTo: 24 }
    ],
    distance: 4,
    mode: 'Walking',
    days: 'A single day',
    modern: 'Jerusalem out to the Mount of Olives',
    note: 'Bethany lies on the eastern slope of the Mount of Olives, a Sabbath day’s walk from the city.',
    sources: [
      'Jesus leads them out as far as Bethany and blesses them (Luke 24:50).',
      'As he blesses them he is carried up into heaven (Luke 24:51).',
      'They return to Jerusalem from the Mount of Olives with great joy (Acts 1:12; Luke 24:52).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 16, y: 36.7, lat: 31.78, lon: 35.23 },
      { ancient: 'Bethany (Mount of Olives)', modern: 'Mount of Olives', x: 84, y: 63.3, lat: 31.77, lon: 35.26 }
    ],
    steps: [
      { label: 'Led out to Bethany', ref: 'Luke 24:50', copy: 'He lifts his hands and blesses them.', miles: 2, at: 1 },
      { label: 'Carried up', ref: 'Luke 24:51', copy: 'While blessing them he parts from them and is taken to heaven.', miles: 0, at: 1 },
      { label: 'He will return', ref: 'Acts 1:11', copy: 'Two men say he will come back as they saw him go.', miles: 0, at: 1 },
      { label: 'Back with joy', ref: 'Luke 24:52-53', copy: 'They return to Jerusalem and bless God in the temple.', miles: 2, at: 0 }
    ]
  },
  {
    id: 'good-samaritan-road',
    title: 'The Road to Jericho',
    subtitle: 'The dangerous descent of the Good Samaritan parable',
    certainty: 'Well attested',
    refs: [
      { book: 'LUK', chFrom: 10, chTo: 10 }
    ],
    distance: 18,
    mode: 'Walking the desert road',
    days: 'A day’s descent',
    modern: 'Jerusalem dropping down to Jericho through the wilderness',
    note: 'This is a parable Jesus tells, set on the real road that drops from Jerusalem to Jericho. The inn is placed at the traditional Inn of the Good Samaritan site.',
    sources: [
      'Jesus sets the parable on the road "going down from Jerusalem to Jericho" (Luke 10:30).',
      'The road drops over 3,000 feet through bandit-prone wilderness in about 18 miles.',
      'The Samaritan brings the wounded man to an inn along the way (Luke 10:34).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 15, y: 85, lat: 31.78, lon: 35.23 },
      { ancient: 'On the road down', modern: 'Judean wilderness road', x: 53, y: 62, lat: 31.79, lon: 35.3 },
      { ancient: 'The inn', modern: 'Inn of the Good Samaritan (traditional site)', x: 85, y: 15, lat: 31.81, lon: 35.36 }
    ],
    steps: [
      { label: 'Going down', ref: 'Luke 10:30', copy: 'In Jesus\' story, a man going down to Jericho is attacked by robbers and left half dead.', miles: 5, at: 1 },
      { label: 'Passed by', ref: 'Luke 10:31-32', copy: 'A priest and then a Levite see him and pass by on the other side.', at: 1 },
      { label: 'The Samaritan’s mercy', ref: 'Luke 10:33-34', copy: 'A Samaritan has compassion, binds up his wounds and puts him on his own animal.', at: 1 },
      { label: 'Care at the inn', ref: 'Luke 10:35-37', copy: 'He pays the innkeeper to look after him. “Go and do likewise,” Jesus says.', miles: 4, at: 2 }
    ]
  },
  {
    id: 'red-sea-crossing',
    title: 'Crossing the Red Sea',
    subtitle: 'Out of Egypt through the sea on dry ground',
    certainty: 'Disputed location',
    refs: [
      { book: 'EXO', chFrom: 14, chTo: 15 }
    ],
    distance: 90,
    mode: 'A nation on the move',
    days: 'The first days out of Egypt',
    modern: 'The eastern Nile Delta toward the Sinai wilderness',
    note: 'Every place on this route, and the crossing point itself, is debated. The stops follow the order Exodus gives.',
    sources: [
      'God leads the people by the wilderness road toward the Red Sea (Exodus 13:18).',
      'They camp before Pi-hahiroth, hemmed between Migdol and the sea (Exodus 14:2).',
      'The sea divides and Israel passes through on dry ground (Exodus 14:21-22).'
    ],
    points: [
      { ancient: 'Rameses', modern: 'eastern Nile Delta (site debated)', x: 10, y: 15, lat: 30.8, lon: 31.83 },
      { ancient: 'Succoth', modern: 'Wadi Tumilat, Egypt', x: 30, y: 32, lat: 30.62, lon: 32.1 },
      { ancient: 'Etham', modern: 'edge of the wilderness', x: 44, y: 48, lat: 30.45, lon: 32.3 },
      { ancient: 'Pi-hahiroth', modern: 'by the sea (site debated)', x: 63, y: 85, lat: 30.05, lon: 32.55 },
      { ancient: 'Wilderness of Shur', modern: 'northwest Sinai', x: 85, y: 71, lat: 30.2, lon: 32.85 }
    ],
    steps: [
      { label: 'Out of Rameses', ref: 'Exodus 12:37-41', copy: 'About six hundred thousand men on foot, besides women and children, set out from Rameses for Succoth.', miles: 25, at: 1 },
      { label: 'The long way round', ref: 'Exodus 13:17-18', copy: 'God leads them by the wilderness road toward the Red Sea, not the short road through Philistine country.', at: 1 },
      { label: 'Camp at Etham', ref: 'Exodus 13:20-22', copy: 'They camp at the edge of the wilderness, led by a pillar of cloud by day and fire by night.', miles: 15, at: 2 },
      { label: 'Hemmed in', ref: 'Exodus 14:1-4', copy: 'God turns them back to camp by the sea at Pi-hahiroth, and Pharaoh thinks they are trapped.', miles: 25, at: 3 },
      { label: 'Through the sea', ref: 'Exodus 14:21-22', copy: 'A strong east wind drives the sea back all night, and Israel walks through on dry ground.', miles: 15, at: 4 },
      { label: 'The waters return', ref: 'Exodus 14:27-31', copy: 'The sea flows back over Pharaoh\'s chariots and horsemen, and the people fear the Lord and believe.', at: 4 },
      { label: 'Into the wilderness', ref: 'Exodus 15:1, 22', copy: 'Moses and Israel sing to the Lord, then go on three days into the wilderness of Shur without finding water.', at: 4 }
    ]
  },
  {
    id: 'seven-churches-revelation',
    title: 'The Seven Churches',
    subtitle: 'The circuit of the seven churches of Revelation',
    certainty: 'Well attested',
    refs: [
      { book: 'REV', chFrom: 1, chTo: 3 }
    ],
    distance: 320,
    mode: 'A messenger’s circuit',
    days: 'A week or more by road',
    modern: 'Western Turkey along the old Roman roads of Asia',
    note: 'John receives the revelation on Patmos. The letters are addressed in the order of a circuit through the province of Asia, which is how the trail is drawn.',
    sources: [
      'John is told to write to the seven churches and name them (Revelation 1:11).',
      'The cities lie along a circular Roman road in the province of Asia.',
      'Each receives a letter tailored to its situation (Revelation 2–3).'
    ],
    points: [
      { ancient: 'Patmos', modern: 'Patmos, Greece', x: 15, y: 85, lat: 37.31, lon: 26.55 },
      { ancient: 'Ephesus', modern: 'Selçuk, Turkey', x: 37, y: 61, lat: 37.94, lon: 27.34 },
      { ancient: 'Smyrna', modern: 'İzmir, Turkey', x: 31, y: 42, lat: 38.42, lon: 27.14 },
      { ancient: 'Pergamum', modern: 'Bergama, Turkey', x: 32, y: 15, lat: 39.13, lon: 27.18 },
      { ancient: 'Thyatira', modern: 'Akhisar, Turkey', x: 50, y: 23, lat: 38.92, lon: 27.84 },
      { ancient: 'Sardis', modern: 'Sart, Turkey', x: 56, y: 40, lat: 38.49, lon: 28.04 },
      { ancient: 'Philadelphia', modern: 'Alaşehir, Turkey', x: 69, y: 45, lat: 38.35, lon: 28.52 },
      { ancient: 'Laodicea', modern: 'near Denizli, Turkey', x: 85, y: 65, lat: 37.84, lon: 29.11 }
    ],
    steps: [
      { label: 'Write to the seven', ref: 'Revelation 1:9-11', copy: 'On the island of Patmos, John is told to write what he sees and send it to the seven churches by name.', at: 0 },
      { label: 'Ephesus', ref: 'Revelation 2:1-7', copy: 'A hardworking church that has abandoned the love it had at first.', miles: 60, at: 1, by: 'sea' },
      { label: 'Smyrna', ref: 'Revelation 2:8-11', copy: 'Be faithful even to the point of death, and receive the crown of life.', miles: 35, at: 2 },
      { label: 'Pergamum', ref: 'Revelation 2:12-17', copy: 'Holding fast to his name where Satan\'s throne is.', miles: 55, at: 3 },
      { label: 'Thyatira', ref: 'Revelation 2:18-29', copy: 'Praised for love and service, warned about tolerating Jezebel.', miles: 45, at: 4 },
      { label: 'Sardis', ref: 'Revelation 3:1-6', copy: 'A reputation for being alive, yet dead: wake up.', miles: 35, at: 5 },
      { label: 'Philadelphia', ref: 'Revelation 3:7-13', copy: 'An open door that no one can shut.', miles: 30, at: 6 },
      { label: 'Laodicea', ref: 'Revelation 3:14-22', copy: 'Neither cold nor hot: the lukewarm church.', miles: 45, at: 7 }
    ]
  },
  {
    id: 'jesus-transfiguration',
    title: 'The Transfiguration',
    subtitle: 'Up a high mountain and back to Galilee',
    certainty: 'Traditional site (debated)',
    refs: [
      { book: 'MAT', chFrom: 17, chTo: 17 }
    ],
    distance: 40,
    mode: 'Walking',
    days: 'Six days after Caesarea Philippi',
    modern: 'The far north of Israel down toward the Sea of Galilee',
    note: 'Matthew calls it only \'a high mountain.\' Mount Hermon, near Caesarea Philippi, is one traditional candidate (Mount Tabor is another).',
    sources: [
      'After six days Jesus leads Peter, James, and John up a high mountain (Matthew 17:1).',
      'He is transfigured, and Moses and Elijah appear (Matthew 17:2-3).',
      'Coming down, he tells them to keep the vision quiet until he is raised (Matthew 17:9).'
    ],
    points: [
      { ancient: 'Caesarea Philippi', modern: 'Banias, Golan', x: 44, y: 37, lat: 33.25, lon: 35.69 },
      { ancient: 'A high mountain', modern: 'Mount Hermon slopes (one proposal)', x: 85, y: 15, lat: 33.42, lon: 35.85 },
      { ancient: 'Galilee', modern: 'Sea of Galilee region', x: 15, y: 85, lat: 32.88, lon: 35.575 }
    ],
    steps: [
      { label: 'Up the mountain', ref: 'Matthew 17:1', copy: 'Six days later he takes Peter, James and John up a high mountain by themselves.', miles: 12, at: 1 },
      { label: 'Transfigured', ref: 'Matthew 17:2-3', copy: 'His face shines like the sun and his clothes become white as light; Moses and Elijah appear with him.', at: 1 },
      { label: 'The voice from the cloud', ref: 'Matthew 17:5-8', copy: 'A bright cloud covers them, and a voice says: listen to My beloved Son.', at: 1 },
      { label: 'Coming down', ref: 'Matthew 17:9-13', copy: 'On the way down he tells them to tell no one until the Son of Man is raised from the dead.', at: 1 },
      { label: 'Back in Galilee', ref: 'Matthew 17:22-23', copy: 'Gathered in Galilee, he tells them again that he will be killed and raised on the third day.', miles: 40, at: 2 }
    ]
  },
  {
    id: 'moses-views-promised-land',
    title: 'Moses on Mount Nebo',
    subtitle: 'Up from the plains of Moab to see the land',
    certainty: 'Well attested',
    refs: [
      { book: 'DEU', chFrom: 34, chTo: 34 }
    ],
    distance: 8,
    mode: 'A final ascent on foot',
    days: 'A single day',
    modern: 'The Jordan valley up to Mount Nebo',
    note: 'Mount Nebo is securely located overlooking the Jordan; Moses’ burial place is deliberately unknown.',
    sources: [
      'Moses goes up from the plains of Moab to Mount Nebo, the top of Pisgah (Deuteronomy 34:1).',
      'The Lord shows him the whole land from Gilead to the western sea (Deuteronomy 34:1-3).',
      'Moses dies there in Moab and is buried in a valley no one can find (Deuteronomy 34:5-6).'
    ],
    points: [
      { ancient: 'Plains of Moab', modern: 'Jordan valley, Jordan', x: 16, y: 20.9, lat: 31.85, lon: 35.62 },
      { ancient: 'Mount Nebo (Pisgah)', modern: 'Mount Nebo, Jordan', x: 84, y: 79.1, lat: 31.77, lon: 35.73 }
    ],
    steps: [
      { label: 'Up to the summit', ref: 'Deuteronomy 34:1', copy: 'Moses climbs from the plains of Moab to Mount Nebo, the top of Pisgah.', miles: 6, at: 1 },
      { label: 'The whole land shown', ref: 'Deuteronomy 34:1-4', copy: '“This is the land that I swore to give Abraham, Isaac, and Jacob,” the Lord says, “but you will not cross into it.”', at: 1 },
      { label: 'Moses dies in Moab', ref: 'Deuteronomy 34:5', copy: 'The servant of the Lord dies there, as the Lord had said.', at: 1 },
      { label: 'A hidden grave', ref: 'Deuteronomy 34:6', copy: 'He is buried in a valley in Moab, and no one knows the place to this day.', at: 1 }
    ]
  },
  {
    id: 'deborah-barak-tabor',
    title: 'Deborah and Barak',
    subtitle: 'Mustering at Mount Tabor against Sisera by the Kishon',
    certainty: 'Approximate route',
    refs: [
      { book: 'JDG', chFrom: 4, chTo: 5 }
    ],
    distance: 55,
    mode: 'Army on the march',
    days: 'The day of battle',
    modern: 'Upper Galilee down to Mount Tabor and the Jezreel valley',
    note: 'Which Kedesh is meant is debated: Kedesh in upper Galilee (shown) or a Kedesh near the Sea of Galilee. Jael\'s tent was near Kedesh (Judges 4:11).',
    sources: [
      'Barak is summoned to gather ten thousand at Mount Tabor (Judges 4:6).',
      'He charges down from Tabor and the Lord routs Sisera (Judges 4:14-15).',
      'The river Kishon sweeps the enemy away (Judges 5:21).'
    ],
    points: [
      { ancient: 'Kedesh', modern: 'Tel Kedesh, Galilee', x: 67, y: 16, lat: 33.11, lon: 35.53 },
      { ancient: 'Mount Tabor', modern: 'Mount Tabor, Israel', x: 51.6, y: 70.9, lat: 32.69, lon: 35.39 },
      { ancient: 'River Kishon', modern: 'Jezreel valley', x: 33, y: 84, lat: 32.59, lon: 35.22 }
    ],
    steps: [
      { label: 'Barak called', ref: 'Judges 4:4-9', copy: 'Deborah sends for Barak at Kedesh: take ten thousand men to Mount Tabor. He will go only if she goes too.', at: 0 },
      { label: 'Up Mount Tabor', ref: 'Judges 4:10-13', copy: 'Ten thousand from Zebulun and Naphtali go up with Barak, and Sisera gathers his 900 iron chariots.', miles: 30, at: 1 },
      { label: 'Down from the mountain', ref: 'Judges 4:14-16', copy: '“Arise,” Deborah tells him, and Barak charges down Tabor as the Lord throws Sisera\'s army into confusion.', miles: 12, at: 2 },
      { label: 'The Kishon sweeps them', ref: 'Judges 5:21', copy: 'Deborah\'s song: the ancient river Kishon swept them away.', at: 2 },
      { label: 'Jael\'s tent', ref: 'Judges 4:17-22', copy: 'Sisera flees on foot to the tent of Jael, near Kedesh, and dies there by her hand.', miles: 40, at: 0 }
    ]
  },
  {
    id: 'samson-gates-hebron',
    title: 'Samson Carries the Gates',
    subtitle: 'From Gaza uphill toward Hebron with the city gates',
    certainty: 'Approximate route',
    refs: [
      { book: 'JDG', chFrom: 16, chTo: 16 }
    ],
    distance: 40,
    mode: 'A feat of strength on foot',
    days: 'A single night',
    modern: 'The Philistine coast up into the Judean hills',
    note: 'He carries the gates "to the top of the hill before Hebron"; the exact hill is unnamed.',
    sources: [
      'Samson goes to Gaza and the men lie in wait at the gate to kill him (Judges 16:1-2).',
      'At midnight he seizes the doors of the city gate, posts and all (Judges 16:3).',
      'He carries them up to the hill that faces Hebron (Judges 16:3).'
    ],
    points: [
      { ancient: 'Gaza', modern: 'Gaza', x: 16, y: 51.9, lat: 31.5, lon: 34.47 },
      { ancient: 'Hill before Hebron', modern: 'Judean hills near Hebron', x: 84, y: 48.1, lat: 31.53, lon: 35.1 }
    ],
    steps: [
      { label: 'Trapped in Gaza', ref: 'Judges 16:1-2', copy: 'The Gazites surround the place and wait at the gate all night.', miles: 0, at: 0 },
      { label: 'Lifting the gates', ref: 'Judges 16:3', copy: 'At midnight Samson tears the gate doors loose, bar and all.', miles: 0, at: 0 },
      { label: 'Up toward Hebron', ref: 'Judges 16:3', copy: 'He carries them on his shoulders to the hill facing Hebron.', miles: 40, at: 1 }
    ]
  },
  {
    id: 'elisha-dothan-chariots',
    title: 'Chariots of Fire at Dothan',
    subtitle: 'A blinded army led from Dothan into Samaria',
    certainty: 'Well attested',
    refs: [
      { book: '2KI', chFrom: 6, chTo: 6 }
    ],
    distance: 12,
    mode: 'Walking',
    days: 'A single day',
    modern: 'The hills of Dothan down to Samaria',
    note: 'Dothan and Samaria are securely located in the central hill country.',
    sources: [
      'The king of Aram sends horses and chariots by night to surround Dothan (2 Kings 6:13-14).',
      'Elisha’s servant sees the hills full of horses and chariots of fire (2 Kings 6:17).',
      'The blinded Arameans are led into the middle of Samaria (2 Kings 6:18-19).'
    ],
    points: [
      { ancient: 'Dothan', modern: 'Tel Dotan, West Bank', x: 56.6, y: 16, lat: 32.41, lon: 35.22 },
      { ancient: 'Samaria', modern: 'Sebastia, West Bank', x: 43.4, y: 84, lat: 32.28, lon: 35.19 }
    ],
    steps: [
      { label: 'Surrounded at night', ref: '2 Kings 6:14', copy: 'A great army with horses and chariots encircles the city.', miles: 0, at: 0 },
      { label: 'More with us', ref: '2 Kings 6:16', copy: '"Those who are with us are more than those who are with them."', miles: 0, at: 0 },
      { label: 'Chariots of fire', ref: '2 Kings 6:17', copy: 'The servant’s eyes open to see the mountain full of fiery chariots.', miles: 0, at: 0 },
      { label: 'Led into Samaria', ref: '2 Kings 6:19-20', copy: 'Elisha leads the blinded army to Samaria, where their eyes are opened.', miles: 11, at: 1 }
    ]
  },
  {
    id: 'david-wilderness-strongholds',
    title: 'David in the Wilderness',
    subtitle: 'Hiding from Saul among the Judean strongholds',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 23, chTo: 24 }
    ],
    distance: 45,
    mode: 'Fugitive on foot',
    days: 'Many weeks of hiding',
    modern: 'The Judean hill country east toward the Dead Sea',
    note: 'Keilah, Ziph, Maon, and En Gedi are placed in the Judean wilderness; the cave at En Gedi is traditional.',
    sources: [
      'David saves Keilah from the Philistines, then flees Saul (1 Samuel 23:5, 13).',
      'He stays in the strongholds of the wildernesses of Ziph and Maon (1 Samuel 23:14, 24-25).',
      'In a cave at En Gedi he spares Saul’s life (1 Samuel 24:1-4).'
    ],
    points: [
      { ancient: 'Keilah', modern: 'Khirbet Qila', x: 16, y: 28.5, lat: 31.61, lon: 35 },
      { ancient: 'Wilderness of Ziph', modern: 'Tel Ziph area', x: 36.9, y: 61.2, lat: 31.45, lon: 35.12 },
      { ancient: 'Wilderness of Maon', modern: 'Tell Main area', x: 38.7, y: 71.5, lat: 31.4, lon: 35.13 },
      { ancient: 'En Gedi', modern: 'Ein Gedi, Dead Sea', x: 84, y: 59.2, lat: 31.46, lon: 35.39 }
    ],
    steps: [
      { label: 'Rescuing Keilah', ref: '1 Samuel 23:5', copy: 'David strikes the Philistines and saves the town.', miles: 0, at: 0 },
      { label: 'Hunted in Ziph', ref: '1 Samuel 23:14', copy: 'He stays in the hill country of Ziph as Saul seeks him daily.', miles: 15, at: 1 },
      { label: 'Escape at Maon', ref: '1 Samuel 23:26-27', copy: 'As Saul closes in, news of a Philistine raid pulls him away.', miles: 8, at: 2 },
      { label: 'Sparing Saul at En Gedi', ref: '1 Samuel 24:4', copy: 'In the cave David cuts Saul’s robe but refuses to harm him.', miles: 22, at: 3 }
    ]
  },
  {
    id: 'philip-azotus-caesarea',
    title: 'Philip Preaches the Coast',
    subtitle: 'From Azotus up the seaboard to Caesarea',
    certainty: 'Approximate route',
    refs: [
      { book: 'ACT', chFrom: 8, chTo: 8 }
    ],
    distance: 60,
    mode: 'Walking the coast road',
    days: 'Several days of preaching',
    modern: 'Ashdod up the Israeli coast to Caesarea',
    note: 'After the Ethiopian, Philip appears at Azotus and evangelizes every town up to Caesarea.',
    sources: [
      'Philip is found at Azotus after baptizing the Ethiopian (Acts 8:40).',
      'He preaches in all the towns as he goes (Acts 8:40).',
      'He continues until he reaches Caesarea (Acts 8:40).'
    ],
    points: [
      { ancient: 'Azotus', modern: 'Ashdod, Israel', x: 15, y: 85, lat: 31.8, lon: 34.65 },
      { ancient: 'Towns along the coast', modern: 'coastal plain', x: 47, y: 60, lat: 32.05, lon: 34.76 },
      { ancient: 'Caesarea', modern: 'Caesarea, Israel', x: 85, y: 15, lat: 32.5, lon: 34.89 }
    ],
    steps: [
      { label: 'Found at Azotus', ref: 'Acts 8:40', copy: 'Philip is found at Azotus after the Spirit carries him away.', miles: 0, at: 0 },
      { label: 'Town by town', ref: 'Acts 8:40', copy: 'He preaches the gospel in every town along the coast.', miles: 35, at: 1 },
      { label: 'On to Caesarea', ref: 'Acts 8:40', copy: 'He keeps on until he comes to Caesarea, his home base.', miles: 25, at: 2 }
    ]
  },
  {
    id: 'jesus-trial-to-golgotha',
    title: 'From Gethsemane to Golgotha',
    subtitle: 'The night and morning of the Passion across Jerusalem',
    certainty: 'Traditional sites',
    refs: [
      { book: 'JHN', chFrom: 18, chTo: 19 }
    ],
    distance: 2,
    mode: 'Walking under arrest',
    days: 'A single night into morning',
    modern: 'The Old City of Jerusalem and just outside its walls',
    note: 'Gethsemane and Golgotha follow long tradition; the high priest\'s house and Pilate\'s headquarters are traditional sites, and both are debated.',
    sources: [
      'Jesus crosses the Kidron Valley to a garden (John 18:1).',
      'He is led to Annas and then to Caiaphas the high priest (John 18:13, 24).',
      'He is taken to the Praetorium before Pilate, then out to Golgotha (John 18:28; 19:16-17).'
    ],
    points: [
      { ancient: 'Gethsemane', modern: 'Garden at the Mount of Olives', x: 81.7, y: 24.9, lat: 31.7795, lon: 35.2396 },
      { ancient: 'House of Caiaphas', modern: 'Mount Zion (traditional)', x: 18.3, y: 84, lat: 31.7715, lon: 35.2295 },
      { ancient: 'The Praetorium', modern: 'Pilate’s headquarters (traditional)', x: 34, y: 16, lat: 31.7807, lon: 35.232 },
      { ancient: 'Golgotha', modern: 'Church of the Holy Sepulchre', x: 20.2, y: 33, lat: 31.7784, lon: 35.2298 }
    ],
    steps: [
      { label: 'Across the Kidron', ref: 'John 18:1', copy: 'Jesus crosses the Kidron Valley with his disciples to a garden.', miles: 1, at: 0 },
      { label: 'Before the high priest', ref: 'John 18:13', copy: 'They bind him and lead him first to Annas, then to Caiaphas.', miles: 1, at: 1 },
      { label: 'To the Praetorium', ref: 'John 18:28', copy: 'Early in the morning they bring him to Pilate’s headquarters.', miles: 0, at: 2 },
      { label: 'Out to Golgotha', ref: 'John 19:16-17', copy: 'Carrying his own cross, he goes out to the Place of a Skull.', miles: 0, at: 3 },
      { label: 'There they crucified him', ref: 'John 19:18', copy: 'They crucify him there, and two others with him, one on either side.', miles: 0, at: 3 }
    ]
  },
  {
    id: 'hagar-flees-sarai',
    title: 'Hagar in the Wilderness',
    subtitle: 'Fleeing Sarai toward Shur and the well of seeing',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 16, chTo: 16 }
    ],
    distance: 60,
    mode: 'Fleeing on foot',
    days: 'A desperate flight',
    modern: 'Hebron south into the Negev toward Egypt',
    note: 'Genesis 16 doesn\'t name Abram\'s camp; he had settled by the oaks of Mamre at Hebron (Genesis 13:18). The spring lies \'between Kadesh and Bered\' (16:14); its exact site is lost.',
    sources: [
      'Sarai deals harshly with Hagar, who flees (Genesis 16:6).',
      'The angel of the Lord finds her by a spring on the way to Shur (Genesis 16:7).',
      'She names the well Beer-lahai-roi (Genesis 16:14).'
    ],
    points: [
      { ancient: 'Mamre', modern: 'near Hebron, West Bank', x: 85, y: 15, lat: 31.55, lon: 35.1 },
      { ancient: 'Beer-lahai-roi', modern: 'Negev, between Kadesh and Bered (site lost)', x: 15, y: 85, lat: 30.6, lon: 34.6 }
    ],
    steps: [
      { label: 'Fleeing Sarai', ref: 'Genesis 16:1-6', copy: 'Treated harshly by Sarai, Hagar runs away.', at: 0 },
      { label: 'The angel at the spring', ref: 'Genesis 16:7-12', copy: 'The angel of the Lord finds her by a spring on the way to Shur and tells her to return.', miles: 70, at: 1 },
      { label: 'The God who sees', ref: 'Genesis 16:13', copy: 'She names the Lord: “You are the God who sees me.”', at: 1 },
      { label: 'The well named', ref: 'Genesis 16:14', copy: 'The well is called Beer-lahai-roi, between Kadesh and Bered.', at: 1 }
    ]
  },
  {
    id: 'abram-tours-canaan',
    title: 'Abram\'s First Tour of Canaan',
    subtitle: 'From Shechem to Bethel and on to the Negev',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 12, chTo: 12 }
    ],
    distance: 90,
    mode: 'Caravan with flocks',
    days: 'A first survey of the land',
    modern: 'The central hill country down to the Negev',
    note: 'Abram pitches at the great trees and builds altars at Shechem and Bethel.',
    sources: [
      'Abram passes to the oak of Moreh at Shechem (Genesis 12:6).',
      'The Lord appears and Abram builds an altar (Genesis 12:7).',
      'He journeys on toward the Negev (Genesis 12:9).'
    ],
    points: [
      { ancient: 'Shechem', modern: 'near Nablus, West Bank', x: 85, y: 15, lat: 32.21, lon: 35.28 },
      { ancient: 'Between Bethel and Ai', modern: 'central highlands, West Bank', x: 77, y: 30, lat: 31.93, lon: 35.23 },
      { ancient: 'The Negev', modern: 'Negev, Israel', x: 15, y: 85, lat: 30.9, lon: 34.85 }
    ],
    steps: [
      { label: 'The oak of Moreh', ref: 'Genesis 12:6', copy: 'Abram passes through the land to the oak of Moreh at Shechem. The Canaanites are in the land.', at: 0 },
      { label: 'An altar at Shechem', ref: 'Genesis 12:7', copy: 'The Lord appears: “I will give this land to your offspring.” Abram builds an altar.', at: 0 },
      { label: 'Between Bethel and Ai', ref: 'Genesis 12:8', copy: 'He pitches his tent, builds an altar and calls on the name of the Lord.', miles: 20, at: 1 },
      { label: 'On toward the Negev', ref: 'Genesis 12:9', copy: 'Abram journeys on by stages toward the Negev.', miles: 80, at: 2 }
    ]
  },
  {
    id: 'jacob-bethel-return',
    title: 'Jacob Returns to Bethel',
    subtitle: 'From Shechem to Bethel, then to Ephrath and Hebron',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 35, chTo: 35 }
    ],
    distance: 55,
    mode: 'Traveling with family and flocks',
    days: 'A journey of grief and worship',
    modern: 'The central hills from Shechem down to Hebron',
    note: 'Rachel dies on the way to Ephrath (Bethlehem); Jacob reaches Isaac at Hebron.',
    sources: [
      'God tells Jacob to go up to Bethel and make an altar (Genesis 35:1).',
      'He builds an altar and names the place El-bethel (Genesis 35:7).',
      'Rachel dies on the way to Ephrath (Genesis 35:19).'
    ],
    points: [
      { ancient: 'Shechem', modern: 'near Nablus, West Bank', x: 85, y: 15, lat: 32.21, lon: 35.28 },
      { ancient: 'Bethel', modern: 'Beitin, West Bank', x: 62, y: 44, lat: 31.93, lon: 35.22 },
      { ancient: 'On the way to Ephrath', modern: 'Rachel\'s Tomb, near Bethlehem (traditional)', x: 54, y: 65, lat: 31.72, lon: 35.2 },
      { ancient: 'Mamre (Hebron)', modern: 'Hebron, West Bank', x: 15, y: 85, lat: 31.53, lon: 35.1 }
    ],
    steps: [
      { label: 'Go up to Bethel', ref: 'Genesis 35:1-4', copy: 'God tells Jacob to go up to Bethel. His household gives up their foreign gods, and Jacob buries them under the oak near Shechem.', at: 0 },
      { label: 'The altar at Bethel', ref: 'Genesis 35:6-7', copy: 'He builds an altar where God had revealed himself when he fled from Esau.', miles: 20, at: 1 },
      { label: 'Named Israel again', ref: 'Genesis 35:9-15', copy: 'God appears again, blesses him and confirms the name Israel and the promise of the land.', at: 1 },
      { label: 'Rachel dies', ref: 'Genesis 35:16-20', copy: 'Still some distance from Ephrath, Rachel dies giving birth to Benjamin and is buried on the way to Bethlehem.', miles: 15, at: 2 },
      { label: 'Home to Isaac', ref: 'Genesis 35:27-29', copy: 'Jacob comes to his father at Mamre, near Hebron. Isaac dies, and Esau and Jacob bury him.', miles: 14, at: 3 }
    ]
  },
  {
    id: 'jacob-funeral-canaan',
    title: 'Jacob\'s Burial Procession',
    subtitle: 'Carrying Jacob from Egypt to the cave of Machpelah',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 50, chTo: 50 }
    ],
    distance: 350,
    mode: 'A great funeral caravan',
    days: 'A long mourning journey',
    modern: 'Egypt up around the Dead Sea to Hebron',
    note: '\'Beyond the Jordan\' (Genesis 50:10) usually means east of the river, which would make this a long way round. The site of Atad\'s threshing floor is unknown.',
    sources: [
      'Joseph goes up to bury his father with a great company (Genesis 50:7).',
      'They mourn at the threshing floor of Atad beyond the Jordan (Genesis 50:10).',
      'He is buried in the cave of Machpelah near Mamre (Genesis 50:13).'
    ],
    points: [
      { ancient: 'Egypt (Goshen)', modern: 'eastern Nile Delta', x: 15, y: 85, lat: 30.8, lon: 31.9 },
      { ancient: 'Threshing floor of Atad', modern: 'beyond the Jordan (site unknown)', x: 85, y: 15, lat: 31.85, lon: 35.58 },
      { ancient: 'Cave of Machpelah', modern: 'Hebron, West Bank', x: 76, y: 37, lat: 31.524, lon: 35.111 }
    ],
    steps: [
      { label: 'Up from Egypt', ref: 'Genesis 50:7-9', copy: 'Pharaoh\'s officials, Egypt\'s elders and Joseph\'s whole household go up with chariots and horsemen to bury Jacob.', at: 0 },
      { label: 'Mourning at Atad', ref: 'Genesis 50:10-11', copy: 'Beyond the Jordan they mourn seven days, and the Canaanites name the place Abel-mizraim.', miles: 300, at: 1 },
      { label: 'Buried at Machpelah', ref: 'Genesis 50:12-13', copy: 'His sons carry him into Canaan and bury him in the cave Abraham bought, just as he commanded.', miles: 45, at: 2 },
      { label: 'Back to Egypt', ref: 'Genesis 50:14', copy: 'Joseph returns to Egypt with his brothers and everyone who went up with him.', miles: 220, at: 0 }
    ]
  },
  {
    id: 'marah-elim',
    title: 'Marah and Elim',
    subtitle: 'From the bitter water to the twelve springs',
    certainty: 'Approximate route',
    refs: [
      { book: 'EXO', chFrom: 15, chTo: 15 }
    ],
    distance: 45,
    mode: 'A nation on the move',
    days: 'The first stops after the sea',
    modern: 'The northwest Sinai wilderness',
    note: 'Marah and Elim are debated sites; they are shown at the traditional locations on the Sinai coast.',
    sources: [
      'Three days in the wilderness of Shur with no water (Exodus 15:22).',
      'The water of Marah is bitter (Exodus 15:23).',
      'At Elim are twelve springs and seventy palms (Exodus 15:27).'
    ],
    points: [
      { ancient: 'Wilderness of Shur', modern: 'northwest Sinai (a broad region)', x: 15, y: 15, lat: 30.2, lon: 32.85 },
      { ancient: 'Marah', modern: 'Sinai coast (site debated)', x: 85, y: 57, lat: 29.6, lon: 33.1 },
      { ancient: 'Elim', modern: 'Sinai oasis (site debated)', x: 57, y: 85, lat: 29.2, lon: 33 }
    ],
    steps: [
      { label: 'No water', ref: 'Exodus 15:22', copy: 'From the Red Sea, Moses leads Israel into the wilderness of Shur. For three days they find no water.', at: 0 },
      { label: 'Bitter Marah', ref: 'Exodus 15:23-24', copy: 'They reach Marah but cannot drink the water, for it is bitter, and the people grumble.', miles: 45, at: 1 },
      { label: 'The log', ref: 'Exodus 15:25-26', copy: 'The Lord shows Moses a log that makes the water sweet. “I am the LORD who heals you.”', at: 1 },
      { label: 'Rest at Elim', ref: 'Exodus 15:27', copy: 'They camp at Elim by twelve springs of water and seventy palm trees.', miles: 28, at: 2 }
    ]
  },
  {
    id: 'rephidim-amalek',
    title: 'Water and War at Rephidim',
    subtitle: 'Water from the rock and the battle with Amalek',
    certainty: 'Approximate route',
    refs: [
      { book: 'EXO', chFrom: 17, chTo: 17 }
    ],
    distance: 35,
    mode: 'Wilderness march',
    days: 'A halt on the way to Sinai',
    modern: 'The southern Sinai wilderness',
    note: 'Exodus places the rock \'at Horeb\' while the camp is at Rephidim; both sites are debated.',
    sources: [
      'Israel camps at Rephidim and finds no water (Exodus 17:1).',
      'Water comes from the rock at Horeb (Exodus 17:6).',
      'Joshua defeats Amalek while Moses lifts his hands (Exodus 17:11-13).'
    ],
    points: [
      { ancient: 'Wilderness of Sin', modern: 'Southern Sinai', x: 16.9, y: 16, lat: 28.9, lon: 33.4 },
      { ancient: 'Rephidim', modern: 'Near Horeb', x: 83.1, y: 84, lat: 28.72, lon: 33.6 }
    ],
    steps: [
      { label: 'No water to drink', ref: 'Exodus 17:1', copy: 'The people quarrel with Moses at Rephidim.', miles: 25, at: 1 },
      { label: 'Water from the rock', ref: 'Exodus 17:6', copy: 'Moses strikes the rock at Horeb and water flows out.', miles: 0, at: 1 },
      { label: 'Hands lifted up', ref: 'Exodus 17:11', copy: 'When Moses raises his hands, Israel prevails.', miles: 0, at: 1 },
      { label: 'Amalek defeated', ref: 'Exodus 17:13', copy: 'Joshua overwhelms Amalek with the sword.', miles: 0, at: 1 }
    ]
  },
  {
    id: 'sihon-og',
    title: 'Victory over Sihon and Og',
    subtitle: 'Battles east of the Jordan from Heshbon to Bashan',
    certainty: 'Approximate route',
    refs: [
      { book: 'NUM', chFrom: 21, chTo: 21 }
    ],
    distance: 120,
    mode: 'Army on the march',
    days: 'The conquest of the east',
    modern: 'Central Jordan north to the Bashan plateau',
    note: 'Heshbon and Edrei are securely located east of the Jordan.',
    sources: [
      'Israel asks Sihon for passage and is refused (Numbers 21:21-23).',
      'They strike Sihon and take Heshbon (Numbers 21:24).',
      'Og of Bashan comes out at Edrei and is defeated (Numbers 21:33-35).'
    ],
    points: [
      { ancient: 'Jahaz', modern: 'Moab plateau, Jordan', x: 40, y: 85, lat: 31.6, lon: 35.9 },
      { ancient: 'Heshbon', modern: 'Hisban, Jordan', x: 29, y: 73, lat: 31.8, lon: 35.81 },
      { ancient: 'Jazer', modern: 'Gilead, Jordan', x: 15, y: 61, lat: 32, lon: 35.7 },
      { ancient: 'Edrei', modern: 'Daraa, Syria', x: 65, y: 24, lat: 32.62, lon: 36.1 }
    ],
    steps: [
      { label: 'Refused passage', ref: 'Numbers 21:21-23', copy: 'Sihon king of the Amorites refuses to let Israel pass and comes out to fight them at Jahaz.', at: 0 },
      { label: 'Heshbon taken', ref: 'Numbers 21:24-26', copy: 'Israel strikes Sihon, takes his land from the Arnon to the Jabbok and settles in Heshbon, his city.', miles: 15, at: 1 },
      { label: 'Jazer taken', ref: 'Numbers 21:32', copy: 'Spies are sent to Jazer, and Israel captures its villages.', miles: 15, at: 2 },
      { label: 'Og at Edrei', ref: 'Numbers 21:33-34', copy: 'They go up the road to Bashan. Og comes out to fight at Edrei, and the Lord says, “Do not fear him.”', miles: 60, at: 3 },
      { label: 'Og defeated', ref: 'Numbers 21:35', copy: 'They strike him down with his sons and his people and take his land.', at: 3 }
    ]
  },
  {
    id: 'joshua-northern-campaign',
    title: 'The Northern Campaign',
    subtitle: 'From Gilgal to the waters of Merom and Hazor',
    certainty: 'Approximate route',
    refs: [
      { book: 'JOS', chFrom: 11, chTo: 11 }
    ],
    distance: 90,
    mode: 'Army on the march',
    days: 'A swift northern strike',
    modern: 'The Jordan valley up to upper Galilee',
    note: 'Joshua 10:43 leaves Israel\'s camp at Gilgal before this campaign.',
    sources: [
      'Kings gather at the waters of Merom against Israel (Joshua 11:5).',
      'Joshua falls on them suddenly (Joshua 11:7).',
      'He captures and burns Hazor, head of those kingdoms (Joshua 11:10-11).'
    ],
    points: [
      { ancient: 'Gilgal', modern: 'Jordan valley', x: 49.5, y: 84, lat: 31.87, lon: 35.5 },
      { ancient: 'Waters of Merom', modern: 'Upper Galilee', x: 47, y: 17.2, lat: 33, lon: 35.45 },
      { ancient: 'Hazor', modern: 'Tel Hazor', x: 53, y: 16, lat: 33.02, lon: 35.57 }
    ],
    steps: [
      { label: 'Kings gather at Merom', ref: 'Joshua 11:1-6', copy: 'Jabin king of Hazor calls the northern kings, and they camp together at the waters of Merom. The Lord tells Joshua not to be afraid.', at: 0 },
      { label: 'A sudden attack', ref: 'Joshua 11:7-8', copy: 'Joshua comes against them suddenly by the waters of Merom, and the Lord gives them into Israel\'s hand.', miles: 80, at: 1 },
      { label: 'Hazor captured', ref: 'Joshua 11:10', copy: 'He turns back and takes Hazor, the head of all those kingdoms.', miles: 8, at: 2 },
      { label: 'Hazor burned', ref: 'Joshua 11:11-13', copy: 'Of all the cities on their mounds, Hazor alone is burned.', at: 2 }
    ]
  },
  {
    id: 'ehud-eglon',
    title: 'Ehud and Eglon',
    subtitle: 'Tribute to Jericho and escape to the Ephraim hills',
    certainty: 'Approximate route',
    refs: [
      { book: 'JDG', chFrom: 3, chTo: 3 }
    ],
    distance: 25,
    mode: 'Secret mission on foot',
    days: 'A daring deliverance',
    modern: 'Jericho up into the central highlands',
    note: 'Judges calls Eglon\'s base the City of Palms, a name used for Jericho (Deuteronomy 34:3). Seirah\'s site is unknown.',
    sources: [
      'Ehud brings tribute to Eglon king of Moab (Judges 3:15-17).',
      'He kills Eglon with a hidden dagger (Judges 3:21).',
      'He escapes to Seirah and rallies Israel (Judges 3:26-27).'
    ],
    points: [
      { ancient: 'City of Palms (Jericho)', modern: 'Jericho, West Bank', x: 57, y: 69, lat: 31.87, lon: 35.44 },
      { ancient: 'Seirah', modern: 'hill country of Ephraim (site unknown)', x: 15, y: 15, lat: 31.97, lon: 35.27 },
      { ancient: 'Fords of the Jordan', modern: 'Jordan crossing toward Moab', x: 85, y: 85, lat: 31.84, lon: 35.55 }
    ],
    steps: [
      { label: 'Bringing tribute', ref: 'Judges 3:12-18', copy: 'After eighteen years under Eglon of Moab, Israel cries out, and the Lord raises up Ehud, a left-handed man, who brings the tribute.', at: 0 },
      { label: 'The hidden sword', ref: 'Judges 3:19-23', copy: 'Ehud returns with a secret message for the king and drives his hidden sword into the very fat Eglon.', at: 0 },
      { label: 'Escape to Seirah', ref: 'Judges 3:24-26', copy: 'While the servants wait outside the locked doors, Ehud escapes past the idols to Seirah.', miles: 15, at: 1 },
      { label: 'The trumpet in Ephraim', ref: 'Judges 3:27-28', copy: 'He blows the trumpet in the hill country of Ephraim, and Israel goes down after him.', at: 1 },
      { label: 'The fords seized', ref: 'Judges 3:28-30', copy: 'They seize the fords of the Jordan, strike ten thousand Moabites, and the land has rest eighty years.', miles: 18, at: 2 }
    ]
  },
  {
    id: 'jephthah-ammon',
    title: 'Jephthah Fights Ammon',
    subtitle: 'From Mizpah of Gilead against the Ammonites',
    certainty: 'Approximate route',
    refs: [
      { book: 'JDG', chFrom: 11, chTo: 11 }
    ],
    distance: 60,
    mode: 'Army on the march',
    days: 'A campaign in Gilead',
    modern: 'The Gilead highlands of Jordan',
    note: 'Which Aroer is meant is uncertain. The Aroer by the Arnon is shown; another Aroer lay near Rabbah (Joshua 13:25).',
    sources: [
      'The people make Jephthah head at Mizpah (Judges 11:11).',
      'The Spirit of the Lord comes on him (Judges 11:29).',
      'He strikes Ammon from Aroer to Minnith (Judges 11:32-33).'
    ],
    points: [
      { ancient: 'Mizpah of Gilead', modern: 'Gilead, Jordan', x: 15, y: 15, lat: 32.3, lon: 35.75 },
      { ancient: 'Aroer to Minnith', modern: 'Ammonite border, Jordan', x: 85, y: 85, lat: 31.7, lon: 35.84 }
    ],
    steps: [
      { label: 'Made head at Mizpah', ref: 'Judges 11:4-11', copy: 'The elders of Gilead bring Jephthah back to lead them, and he repeats all his terms before the Lord at Mizpah.', at: 0 },
      { label: 'The Spirit comes', ref: 'Judges 11:29-31', copy: 'The Spirit of the Lord comes on him. He passes through Gilead and Manasseh, and makes a vow.', at: 0 },
      { label: 'Twenty cities struck', ref: 'Judges 11:32-33', copy: 'The Lord gives the Ammonites into his hand, from Aroer to the area of Minnith.', miles: 45, at: 1 },
      { label: 'Home to Mizpah', ref: 'Judges 11:34-35', copy: 'His only child, his daughter, comes out dancing with tambourines to meet him.', miles: 45, at: 0 }
    ]
  },
  {
    id: 'danites-migrate-laish',
    title: 'The Danites Migrate',
    subtitle: 'From Zorah and Eshtaol to far-northern Laish',
    certainty: 'Approximate route',
    refs: [
      { book: 'JDG', chFrom: 18, chTo: 18 }
    ],
    distance: 100,
    mode: 'A tribe on the move',
    days: 'A migration north',
    modern: 'The Shephelah all the way to the foot of Hermon',
    note: 'Micah\'s house is somewhere in the hill country of Ephraim; the spot is unknown. Mahaneh-dan was west of Kiriath-jearim (Judges 18:12).',
    sources: [
      'Five Danites are sent to spy out the land (Judges 18:2).',
      'Six hundred armed men set out from Zorah and Eshtaol (Judges 18:11).',
      'They strike Laish and rename it Dan (Judges 18:27-29).'
    ],
    points: [
      { ancient: 'Zorah and Eshtaol', modern: 'Shephelah, Israel', x: 15, y: 85, lat: 31.77, lon: 34.99 },
      { ancient: 'Micah\'s house', modern: 'hill country of Ephraim (spot unknown)', x: 37, y: 72, lat: 32.05, lon: 35.2 },
      { ancient: 'Laish (Dan)', modern: 'Tel Dan, Israel', x: 85, y: 15, lat: 33.25, lon: 35.65 },
      { ancient: 'Mahaneh-dan', modern: 'west of Kiriath-jearim', x: 23, y: 84, lat: 31.8, lon: 35.07 }
    ],
    steps: [
      { label: 'Spies sent out', ref: 'Judges 18:1-2', copy: 'With no land of its own yet, the tribe of Dan sends five men to explore.', at: 0 },
      { label: 'A priest at Micah\'s', ref: 'Judges 18:2-6', copy: 'They lodge at Micah\'s house and ask his Levite to inquire of God for them.', miles: 25, at: 1 },
      { label: 'Quiet Laish', ref: 'Judges 18:7-10', copy: 'They find Laish living quiet and secure, far from any help, and report back.', miles: 85, at: 2 },
      { label: 'Six hundred march', ref: 'Judges 18:11-12', copy: 'Six hundred armed men set out and camp at Kiriath-jearim, at the place called Mahaneh-dan.', miles: 105, at: 3 },
      { label: 'Micah\'s idols taken', ref: 'Judges 18:13-26', copy: 'In Ephraim they carry off Micah\'s carved image and his priest.', miles: 20, at: 1 },
      { label: 'Laish struck, renamed Dan', ref: 'Judges 18:27-29', copy: 'They strike the unsuspecting city, burn it, rebuild it and name it Dan.', miles: 85, at: 2 }
    ]
  },
  {
    id: 'hannah-shiloh',
    title: 'Hannah at Shiloh',
    subtitle: 'The yearly pilgrimage from Ramah to the tabernacle',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 1, chTo: 1 }
    ],
    distance: 18,
    mode: 'Family pilgrimage',
    days: 'A yearly journey',
    modern: 'The Benjamin hills up to Shiloh',
    note: 'Elkanah\'s town, Ramathaim-zophim (1 Samuel 1:1), is usually identified with Ramah.',
    sources: [
      'Elkanah goes up yearly to worship at Shiloh (1 Samuel 1:3).',
      'Hannah prays in bitterness of soul for a son (1 Samuel 1:10).',
      'She brings the boy Samuel to the house of the Lord (1 Samuel 1:24).'
    ],
    points: [
      { ancient: 'Ramah', modern: 'Er-Ram, West Bank', x: 36.3, y: 84, lat: 31.87, lon: 35.2 },
      { ancient: 'Shiloh', modern: 'Khirbet Seilun', x: 63.7, y: 16, lat: 32.06, lon: 35.29 }
    ],
    steps: [
      { label: 'Up to Shiloh', ref: '1 Samuel 1:3-8', copy: 'Year after year Elkanah goes up to worship, and Hannah, who has no children, weeps and will not eat.', miles: 14, at: 1 },
      { label: 'Hannah prays', ref: '1 Samuel 1:9-18', copy: 'In deep distress she prays and vows: if the Lord gives her a son, she will give him to the Lord.', at: 1 },
      { label: 'Samuel is born', ref: '1 Samuel 1:19-20', copy: 'Back home at Ramah, she bears a son and names him Samuel.', miles: 14, at: 0 },
      { label: 'Given to the Lord', ref: '1 Samuel 1:24-28', copy: 'Once he is weaned, she brings the boy to the house of the Lord at Shiloh.', miles: 14, at: 1 }
    ]
  },
  {
    id: 'ark-returns-beth-shemesh',
    title: 'The Ark Comes Home',
    subtitle: 'From Ekron to Beth-shemesh and Kiriath-jearim',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 6, chTo: 7 }
    ],
    distance: 25,
    mode: 'Drawn by a new cart',
    days: 'A single day',
    modern: 'The Philistine plain up into the Judean hills',
    note: 'The cows pull the cart straight toward Israel without guidance.',
    sources: [
      'The Philistines send the ark on a new cart from Ekron (1 Samuel 6:10-11).',
      'The cows go straight to Beth-shemesh (1 Samuel 6:12).',
      'The ark is taken up to Kiriath-jearim (1 Samuel 7:1).'
    ],
    points: [
      { ancient: 'Ekron', modern: 'Tel Miqne, Israel', x: 16, y: 50, lat: 31.78, lon: 34.85 },
      { ancient: 'Beth-shemesh', modern: 'Tel Beit Shemesh', x: 51.4, y: 59.6, lat: 31.75, lon: 34.98 },
      { ancient: 'Kiriath-jearim', modern: 'Judean hills', x: 84, y: 40.4, lat: 31.81, lon: 35.1 }
    ],
    steps: [
      { label: 'Sent on a cart', ref: '1 Samuel 6:11', copy: 'The ark and the golden offerings are set on the cart.', miles: 0, at: 0 },
      { label: 'Straight to Beth-shemesh', ref: '1 Samuel 6:12', copy: 'The cows go straight up the road, lowing as they go.', miles: 8, at: 1 },
      { label: 'A holy fear', ref: '1 Samuel 6:19', copy: 'Some are struck for looking into the ark of the Lord.', miles: 0, at: 1 },
      { label: 'Up to Kiriath-jearim', ref: '1 Samuel 7:1', copy: 'They take the ark to the house of Abinadab on the hill.', miles: 10, at: 2 }
    ]
  },
  {
    id: 'saul-rescues-jabesh',
    title: 'Saul Rescues Jabesh-Gilead',
    subtitle: 'Saul\'s first victory across the Jordan',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 11, chTo: 11 }
    ],
    distance: 50,
    mode: 'Army on the march',
    days: 'A night march to battle',
    modern: 'Benjamin across the Jordan into Gilead',
    note: 'Bezek is usually placed at Khirbet Ibziq, northeast of Shechem.',
    sources: [
      'Messengers reach Gibeah and the people weep (1 Samuel 11:4).',
      'Saul musters Israel at Bezek (1 Samuel 11:8).',
      'He routs the Ammonites by the morning watch (1 Samuel 11:11).'
    ],
    points: [
      { ancient: 'Gibeah', modern: 'Tell el-Ful', x: 15, y: 85, lat: 31.82, lon: 35.23 },
      { ancient: 'Bezek', modern: 'Khirbet Ibziq (likely)', x: 40, y: 24, lat: 32.37, lon: 35.38 },
      { ancient: 'Jabesh-gilead', modern: 'Gilead, Jordan', x: 85, y: 15, lat: 32.45, lon: 35.65 },
      { ancient: 'Gilgal', modern: 'Jordan valley near Jericho (site debated)', x: 60, y: 79, lat: 31.87, lon: 35.5 }
    ],
    steps: [
      { label: 'News at Gibeah', ref: '1 Samuel 11:4-7', copy: 'The people weep at Nahash\'s threat to Jabesh. The Spirit of God comes on Saul as he comes in from the field.', at: 0 },
      { label: 'Mustered at Bezek', ref: '1 Samuel 11:8-10', copy: 'Saul counts the army of Israel and Judah at Bezek.', miles: 40, at: 1 },
      { label: 'The dawn attack', ref: '1 Samuel 11:11', copy: 'In three companies they strike the Ammonites until the heat of the day.', miles: 20, at: 2 },
      { label: 'The kingdom renewed', ref: '1 Samuel 11:14-15', copy: 'All the people go to Gilgal and make Saul king before the Lord.', miles: 45, at: 3 }
    ]
  },
  {
    id: 'jonathan-michmash',
    title: 'Jonathan\'s Climb at Michmash',
    subtitle: 'A daring raid through the rocky pass',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 14, chTo: 14 }
    ],
    distance: 8,
    mode: 'Climbing the pass',
    days: 'A single bold day',
    modern: 'The ravines north of Jerusalem',
    note: 'The crags Bozez and Seneh guard the pass between Geba and Michmash.',
    sources: [
      'Between the passes are two rocky crags, Bozez and Seneh (1 Samuel 14:4).',
      'Jonathan trusts the Lord to save by many or by few (1 Samuel 14:6).',
      'He climbs up and the Philistines fall before him (1 Samuel 14:13).'
    ],
    points: [
      { ancient: 'Gibeah', modern: 'Tell el-Ful', x: 16, y: 83.4, lat: 31.82, lon: 35.23 },
      { ancient: 'Geba', modern: 'Jaba, West Bank', x: 61.3, y: 30, lat: 31.86, lon: 35.27 },
      { ancient: 'Michmash', modern: 'Mukhmas, West Bank', x: 84, y: 16.6, lat: 31.87, lon: 35.29 }
    ],
    steps: [
      { label: 'The rocky pass', ref: '1 Samuel 14:1-5', copy: 'Saul stays on the outskirts of Gibeah while Jonathan and his armor-bearer slip toward the Philistine outpost between two crags.', miles: 4, at: 1 },
      { label: 'By many or by few', ref: '1 Samuel 14:6', copy: 'Jonathan says nothing can keep the Lord from saving, whether by many or by few.', at: 1 },
      { label: 'The climb', ref: '1 Samuel 14:13-15', copy: 'He climbs up on hands and feet, and the Philistines fall before him. The ground shakes.', miles: 1, at: 2 },
      { label: 'The Lord saves Israel', ref: '1 Samuel 14:20-23', copy: 'Saul\'s army joins in, and the Lord saves Israel that day.', at: 2 }
    ]
  },
  {
    id: 'samuel-anoints-david',
    title: 'Samuel Anoints David',
    subtitle: 'From Ramah to Bethlehem to anoint a shepherd-king',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 16, chTo: 16 }
    ],
    distance: 20,
    mode: 'Walking',
    days: 'A single journey',
    modern: 'The Benjamin hills down to Bethlehem',
    note: 'Samuel goes to Jesse of Bethlehem at the Lord’s command.',
    sources: [
      'The Lord sends Samuel to Jesse in Bethlehem (1 Samuel 16:1).',
      'The elders of Bethlehem tremble at his coming (1 Samuel 16:4).',
      'Samuel anoints David among his brothers (1 Samuel 16:13).'
    ],
    points: [
      { ancient: 'Ramah', modern: 'Er-Ram, West Bank', x: 50, y: 16, lat: 31.87, lon: 35.2 },
      { ancient: 'Bethlehem', modern: 'Bethlehem', x: 50, y: 84, lat: 31.7, lon: 35.2 }
    ],
    steps: [
      { label: 'Sent to Bethlehem', ref: '1 Samuel 16:1', copy: '“Fill your horn with oil and go. I am sending you to Jesse of Bethlehem.”', miles: 12, at: 1 },
      { label: 'The elders tremble', ref: '1 Samuel 16:4-5', copy: 'The town elders come trembling, and Samuel says he has come in peace to sacrifice.', at: 1 },
      { label: 'The youngest son', ref: '1 Samuel 16:6-12', copy: 'The Lord looks at the heart, not outward appearance. David, out tending the sheep, is sent for.', at: 1 },
      { label: 'Anointed with oil', ref: '1 Samuel 16:13', copy: 'From that day on, the Spirit of the Lord rushes upon David.', at: 1 },
      { label: 'Back to Ramah', ref: '1 Samuel 16:13', copy: 'Then Samuel sets out and goes home to Ramah.', miles: 12, at: 0 }
    ]
  },
  {
    id: 'david-nob-gath',
    title: 'David Flees to Nob and Gath',
    subtitle: 'From the priests at Nob to the Philistine king',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 21, chTo: 21 }
    ],
    distance: 35,
    mode: 'Fugitive on foot',
    days: 'A frightened flight',
    modern: 'Jerusalem’s edge down to the Philistine plain',
    note: 'At Gath David feigns madness before Achish to escape.',
    sources: [
      'David comes to Ahimelech the priest at Nob (1 Samuel 21:1).',
      'He is given the holy bread and the sword of Goliath (1 Samuel 21:6,9).',
      'At Gath he pretends to be insane before Achish (1 Samuel 21:13).'
    ],
    points: [
      { ancient: 'Nob', modern: 'Near Jerusalem', x: 84, y: 40.8, lat: 31.79, lon: 35.24 },
      { ancient: 'Gath', modern: 'Tell es-Safi', x: 16, y: 59.2, lat: 31.7, lon: 34.85 }
    ],
    steps: [
      { label: 'Bread at Nob', ref: '1 Samuel 21:1-6', copy: 'Ahimelech the priest gives David the consecrated bread.', at: 0 },
      { label: 'Goliath\'s sword', ref: '1 Samuel 21:8-9', copy: 'David takes the sword of Goliath, wrapped in a cloth behind the ephod.', at: 0 },
      { label: 'Fleeing to Gath', ref: '1 Samuel 21:10-12', copy: 'He flees to Achish king of Gath, where he is recognized and becomes afraid.', miles: 25, at: 1 },
      { label: 'Feigning madness', ref: '1 Samuel 21:13-15', copy: 'He scratches on the doors of the gate and lets saliva run down his beard.', at: 1 }
    ]
  },
  {
    id: 'david-adullam-moab',
    title: 'David at the Cave of Adullam',
    subtitle: 'Gathering a band, then sheltering his family in Moab',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 22, chTo: 22 }
    ],
    distance: 70,
    mode: 'Fugitive on foot',
    days: 'The outlaw years begin',
    modern: 'The Shephelah caves east to Moab',
    note: 'Mizpeh of Moab and the forest of Hereth are unknown sites; both are placed approximately.',
    sources: [
      'David escapes to the cave of Adullam (1 Samuel 22:1).',
      'Four hundred distressed men gather to him (1 Samuel 22:2).',
      'He brings his parents to the king of Moab (1 Samuel 22:3).'
    ],
    points: [
      { ancient: 'Cave of Adullam', modern: 'Shephelah, Israel', x: 15, y: 15, lat: 31.65, lon: 34.96 },
      { ancient: 'Mizpeh of Moab', modern: 'Moab plateau, Jordan (site unknown)', x: 85, y: 85, lat: 31.5, lon: 35.7 },
      { ancient: 'Forest of Hereth', modern: 'land of Judah (site unknown)', x: 22, y: 38, lat: 31.6, lon: 35.03 }
    ],
    steps: [
      { label: 'The cave of Adullam', ref: '1 Samuel 22:1', copy: 'David escapes to the cave, and his brothers and father\'s household come down to him.', at: 0 },
      { label: 'Four hundred gather', ref: '1 Samuel 22:2', copy: 'Everyone in distress, in debt or discontented gathers to him, and he becomes their leader.', at: 0 },
      { label: 'Parents to Moab', ref: '1 Samuel 22:3-4', copy: 'He asks the king of Moab to let his father and mother stay there.', miles: 45, at: 1 },
      { label: 'Into Judah', ref: '1 Samuel 22:5', copy: 'The prophet Gad tells him to leave the stronghold, so he goes to the forest of Hereth.', miles: 42, at: 2 }
    ]
  },
  {
    id: 'saul-endor',
    title: 'Saul and the Medium of Endor',
    subtitle: 'A desperate night journey before the last battle',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 28, chTo: 28 }
    ],
    distance: 10,
    mode: 'By night, in disguise',
    days: 'A fateful night',
    modern: 'The Jezreel valley to the slopes of Moreh',
    note: 'The armies camp at Shunem and Gilboa; Endor lies behind enemy lines.',
    sources: [
      'The Philistines camp at Shunem, Israel at Gilboa (1 Samuel 28:4).',
      'Saul seeks a medium at Endor (1 Samuel 28:7).',
      'He goes by night in disguise (1 Samuel 28:8).'
    ],
    points: [
      { ancient: 'Mount Gilboa', modern: 'Mount Gilboa, Israel', x: 85, y: 85, lat: 32.46, lon: 35.42 },
      { ancient: 'Endor', modern: 'Ein Dor area', x: 15, y: 15, lat: 32.64, lon: 35.4 }
    ],
    steps: [
      { label: 'Armies face off', ref: '1 Samuel 28:4-6', copy: 'The Philistines camp at Shunem and Israel at Gilboa. Saul is terrified, and the Lord does not answer him.', at: 0 },
      { label: 'Seeking a medium', ref: '1 Samuel 28:7', copy: 'Saul tells his servants to find him a woman who is a medium; there is one at Endor.', at: 0 },
      { label: 'By night, disguised', ref: '1 Samuel 28:8-14', copy: 'In disguise and by night, he goes to her, and Samuel appears.', miles: 12, at: 1 },
      { label: 'Samuel\'s word', ref: '1 Samuel 28:15-19', copy: 'Samuel says the Lord has torn the kingdom from Saul; tomorrow he and his sons will be with him.', at: 1 },
      { label: 'Back in the night', ref: '1 Samuel 28:20-25', copy: 'Saul collapses, eats what the woman prepares, and goes away that same night.', miles: 12, at: 0 }
    ]
  },
  {
    id: 'david-king-hebron',
    title: 'David Becomes King at Hebron',
    subtitle: 'From Ziklag up to be anointed king of Judah',
    certainty: 'Approximate route',
    refs: [
      { book: '2SA', chFrom: 2, chTo: 2 }
    ],
    distance: 30,
    mode: 'Royal move with households',
    days: 'A new beginning',
    modern: 'The western Negev up to Hebron',
    note: 'David inquires of the Lord and is told to go up to Hebron.',
    sources: [
      'David asks the Lord, who says, "Go up to Hebron" (2 Samuel 2:1).',
      'He brings his men and their households (2 Samuel 2:3).',
      'The men of Judah anoint him king at Hebron (2 Samuel 2:4).'
    ],
    points: [
      { ancient: 'Ziklag', modern: 'Western Negev', x: 16, y: 69.1, lat: 31.3, lon: 34.62 },
      { ancient: 'Hebron', modern: 'Hebron', x: 84, y: 30.9, lat: 31.53, lon: 35.1 }
    ],
    steps: [
      { label: '"Go up to Hebron"', ref: '2 Samuel 2:1', copy: 'David inquires of the Lord and is sent to Hebron.', miles: 0, at: 0 },
      { label: 'Households resettle', ref: '2 Samuel 2:3', copy: 'He brings his men to live in the towns of Hebron.', miles: 30, at: 1 },
      { label: 'Anointed over Judah', ref: '2 Samuel 2:4', copy: 'The men of Judah anoint David king.', miles: 0, at: 1 },
      { label: 'Seven years at Hebron', ref: '2 Samuel 2:11', copy: 'He reigns over Judah there seven years and six months.', miles: 0, at: 1 }
    ]
  },
  {
    id: 'david-rabbah-ammon',
    title: 'The Siege of Rabbah',
    subtitle: 'While Joab besieges Ammon\'s capital, David stays home',
    certainty: 'Approximate route',
    refs: [
      { book: '2SA', chFrom: 11, chTo: 12 }
    ],
    distance: 45,
    mode: 'Army on the march',
    days: 'A spring campaign',
    modern: 'Jerusalem east to modern Amman',
    note: 'Rabbah of the Ammonites is modern Amman; David joins the siege at its end.',
    sources: [
      'Joab besieges Rabbah while David remains in Jerusalem (2 Samuel 11:1).',
      'Joab takes the royal city and calls for David (2 Samuel 12:26-28).',
      'David captures Rabbah and takes its crown (2 Samuel 12:29-30).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 16, y: 59.7, lat: 31.78, lon: 35.23 },
      { ancient: 'Rabbah', modern: 'Amman, Jordan', x: 84, y: 40.3, lat: 31.95, lon: 35.93 }
    ],
    steps: [
      { label: 'David stays behind', ref: '2 Samuel 11:1', copy: 'In the spring, Joab and the army besiege Rabbah, but David stays in Jerusalem.', at: 0 },
      { label: 'Joab\'s message', ref: '2 Samuel 12:26-28', copy: 'Joab captures the royal city and sends for David to come and take Rabbah himself.', at: 0 },
      { label: 'Rabbah captured', ref: '2 Samuel 12:29-30', copy: 'David gathers the army, goes to Rabbah and takes it, and the king\'s crown is placed on his head.', miles: 45, at: 1 },
      { label: 'Home to Jerusalem', ref: '2 Samuel 12:31', copy: 'Then David and all the army return to Jerusalem.', miles: 45, at: 0 }
    ]
  },
  {
    id: 'sheba-revolt',
    title: 'Sheba\'s Revolt',
    subtitle: 'Joab pursues a rebel to Abel of Beth-maacah',
    certainty: 'Approximate route',
    refs: [
      { book: '2SA', chFrom: 20, chTo: 20 }
    ],
    distance: 110,
    mode: 'Army in pursuit',
    days: 'A pursuit to the far north',
    modern: 'Jerusalem all the way to the Lebanese border',
    note: 'Abel-beth-maacah lay at the far north; a wise woman ends the siege.',
    sources: [
      'Israel follows Sheba while Judah stays with David (2 Samuel 20:2).',
      'Sheba flees to Abel of Beth-maacah (2 Samuel 20:14).',
      'A wise woman ends the siege (2 Samuel 20:22).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 24, y: 85, lat: 31.78, lon: 35.23 },
      { ancient: 'Gibeon', modern: 'El-Jib, West Bank', x: 15, y: 82, lat: 31.85, lon: 35.18 },
      { ancient: 'Abel-beth-maacah', modern: 'Tel Abel, northern Israel', x: 85, y: 15, lat: 33.26, lon: 35.58 }
    ],
    steps: [
      { label: 'Israel follows Sheba', ref: '2 Samuel 20:1-3', copy: 'Sheba blows a trumpet and Israel deserts David, but Judah stays with its king all the way to Jerusalem.', at: 0 },
      { label: 'At the great stone', ref: '2 Samuel 20:7-10', copy: 'Joab\'s men set out after Sheba. At the great stone in Gibeon, Joab kills Amasa.', miles: 6, at: 1 },
      { label: 'Through all Israel', ref: '2 Samuel 20:14-15', copy: 'Sheba passes through all the tribes to Abel-beth-maacah, and Joab builds a siege ramp against it.', miles: 105, at: 2 },
      { label: 'A wise woman', ref: '2 Samuel 20:16-22', copy: 'She persuades the city, and Sheba\'s head is thrown over the wall to Joab.', at: 2 },
      { label: 'Back to the king', ref: '2 Samuel 20:22', copy: 'Joab blows the trumpet and returns to the king in Jerusalem.', miles: 110, at: 0 }
    ]
  },
  {
    id: 'solomon-cedars-lebanon',
    title: 'Cedars for the Temple',
    subtitle: 'Hiram\'s timber floated from Lebanon to Jerusalem',
    certainty: 'Approximate route',
    refs: [
      { book: '1KI', chFrom: 5, chTo: 5 }
    ],
    distance: 120,
    mode: 'Rafts by sea, then overland',
    days: 'A great building effort',
    modern: 'Lebanon down the coast to Jerusalem',
    note: '1 Kings 5:9 says the logs were floated in rafts to the place Solomon would name; 2 Chronicles 2:16 names it as Joppa.',
    sources: [
      'Solomon asks Hiram for cedars of Lebanon (1 Kings 5:6).',
      'The logs are floated by sea to the appointed place (1 Kings 5:9).',
      'Thirty thousand laborers work in relays in Lebanon (1 Kings 5:13-14).'
    ],
    points: [
      { ancient: 'Lebanon (Hiram of Tyre)', modern: 'Tyre, Lebanon', x: 81, y: 15, lat: 33.27, lon: 35.2 },
      { ancient: 'Joppa', modern: 'Jaffa, Israel', x: 15, y: 72, lat: 32.05, lon: 34.75 },
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 85, y: 85, lat: 31.78, lon: 35.23 }
    ],
    steps: [
      { label: 'Cedars of Lebanon', ref: '1 Kings 5:1-6', copy: 'Solomon asks Hiram for cedar, for no one can cut timber like the Sidonians.', at: 0 },
      { label: 'Laborers in relays', ref: '1 Kings 5:13-14', copy: 'Thirty thousand men go to Lebanon in shifts of ten thousand a month.', at: 0 },
      { label: 'Floated by sea', ref: '1 Kings 5:8-9', copy: 'Hiram\'s men bring the logs down to the sea and float them in rafts.', miles: 85, at: 1, by: 'sea' },
      { label: 'Stone and timber', ref: '1 Kings 5:17-18', copy: 'The builders prepare the timber and great cut stones for the house of the Lord.', miles: 35, at: 2 }
    ]
  },
  {
    id: 'elisha-shunem',
    title: 'Elisha and the Shunammite',
    subtitle: 'Between Shunem and Mount Carmel to raise a child',
    certainty: 'Approximate route',
    refs: [
      { book: '2KI', chFrom: 4, chTo: 4 }
    ],
    distance: 30,
    mode: 'Riding and walking',
    days: 'A day of grief and joy',
    modern: 'The Jezreel valley to Mount Carmel',
    note: 'Shunem and Mount Carmel are securely located in the north.',
    sources: [
      'The woman of Shunem prepares a room for Elisha (2 Kings 4:8-10).',
      'Her son dies on her knees (2 Kings 4:20).',
      'She rides to Elisha at Mount Carmel (2 Kings 4:25).'
    ],
    points: [
      { ancient: 'Shunem', modern: 'Sulam, Israel', x: 84, y: 68.1, lat: 32.6, lon: 35.34 },
      { ancient: 'Mount Carmel', modern: 'Mount Carmel, Israel', x: 16, y: 31.9, lat: 32.73, lon: 35.05 }
    ],
    steps: [
      { label: 'A room for the prophet', ref: '2 Kings 4:8-10', copy: 'A woman of Shunem and her husband build a small upper room for Elisha.', at: 0 },
      { label: 'The child dies', ref: '2 Kings 4:18-20', copy: 'The son promised to her sits on her lap until noon, and then he dies.', at: 0 },
      { label: 'Riding to Carmel', ref: '2 Kings 4:24-28', copy: 'She saddles the donkey and rides to the man of God at Mount Carmel.', miles: 18, at: 1 },
      { label: 'The boy raised', ref: '2 Kings 4:32-37', copy: 'Back at the house, the child sneezes seven times and opens his eyes.', miles: 18, at: 0 }
    ]
  },
  {
    id: 'jehu-revolt',
    title: 'Jehu\'s Furious Drive',
    subtitle: 'From Ramoth-gilead racing to Jezreel',
    certainty: 'Approximate route',
    refs: [
      { book: '2KI', chFrom: 9, chTo: 9 }
    ],
    distance: 45,
    mode: 'Charging by chariot',
    days: 'A single violent day',
    modern: 'Gilead across the Jordan to Jezreel',
    note: 'Jehu drives from Ramoth-gilead to seize the throne at Jezreel.',
    sources: [
      'Jehu is anointed king at Ramoth-gilead (2 Kings 9:6).',
      'He rides furiously toward Jezreel (2 Kings 9:16).',
      'He is recognized by his mad driving (2 Kings 9:20).'
    ],
    points: [
      { ancient: 'Ramoth-gilead', modern: 'Tell er-Rumeith, near Ramtha (one proposal)', x: 85, y: 85, lat: 32.53, lon: 36 },
      { ancient: 'Jezreel', modern: 'Tel Yizre’el', x: 16, y: 53.1, lat: 32.56, lon: 35.33 }
    ],
    steps: [
      { label: 'Anointed in secret', ref: '2 Kings 9:1-10', copy: 'At Ramoth-gilead, a young prophet sent by Elisha pours oil on Jehu\'s head in an inner room and runs off.', at: 0 },
      { label: 'Riding to Jezreel', ref: '2 Kings 9:14-16', copy: 'Jehu mounts his chariot and rides to Jezreel, where King Joram is recovering from his wounds.', miles: 40, at: 1 },
      { label: '“Driving like a madman”', ref: '2 Kings 9:17-20', copy: 'The watchman reports: “He is driving like a madman!”', at: 1 },
      { label: 'Joram struck down', ref: '2 Kings 9:21-26', copy: 'They meet at Naboth\'s field. Jehu draws his bow and shoots Joram between the shoulders.', at: 1 },
      { label: 'Jezebel\'s end', ref: '2 Kings 9:30-37', copy: 'Jezebel is thrown down from a window, as the Lord had spoken through Elijah.', at: 1 }
    ]
  },
  {
    id: 'sennacherib-jerusalem',
    title: 'Sennacherib Threatens Jerusalem',
    subtitle: 'The Assyrian army from Lachish to Hezekiah\'s walls',
    certainty: 'Well attested',
    refs: [
      { book: '2KI', chFrom: 18, chTo: 19 }
    ],
    distance: 30,
    mode: 'Assyrian army on the march',
    days: 'A siege crisis',
    modern: 'The Shephelah up to Jerusalem',
    note: 'Where the Assyrian camp was when it was struck isn\'t said. The king had moved on from Lachish to fight Libnah (2 Kings 19:8).',
    sources: [
      'Hezekiah sends tribute to Sennacherib at Lachish (2 Kings 18:14).',
      'The Assyrians come up to Jerusalem (2 Kings 18:17).',
      'The angel of the Lord strikes the Assyrian camp (2 Kings 19:35).'
    ],
    points: [
      { ancient: 'Lachish', modern: 'Tel Lachish', x: 16, y: 73.1, lat: 31.56, lon: 34.85 },
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 84, y: 26.9, lat: 31.78, lon: 35.23 }
    ],
    steps: [
      { label: 'Tribute to Lachish', ref: '2 Kings 18:13-16', copy: 'Hezekiah sends silver and gold to the king of Assyria at Lachish.', at: 0 },
      { label: 'The army at the wall', ref: '2 Kings 18:17-25', copy: 'A great force comes up from Lachish and stands by the conduit of the upper pool, mocking Judah\'s trust in the Lord.', miles: 28, at: 1 },
      { label: 'The letter spread out', ref: '2 Kings 19:14-19', copy: 'Hezekiah spreads the threatening letter before the Lord and prays.', at: 1 },
      { label: 'The camp struck', ref: '2 Kings 19:35-36', copy: 'That night the angel of the Lord strikes the Assyrian camp, and Sennacherib goes home to Nineveh.', at: 1 }
    ]
  },
  {
    id: 'zedekiah-flight',
    title: 'Zedekiah\'s Flight',
    subtitle: 'The last king flees Jerusalem and is caught near Jericho',
    certainty: 'Approximate route',
    refs: [
      { book: '2KI', chFrom: 25, chTo: 25 }
    ],
    distance: 230,
    mode: 'Fleeing by night, then captive',
    days: 'The fall of Jerusalem',
    modern: 'Jerusalem to Jericho, then far north to Syria',
    note: 'Riblah, where Nebuchadnezzar held court, lay on the Orontes in Syria.',
    sources: [
      'The army flees by night toward the Arabah (2 Kings 25:4).',
      'The Chaldeans overtake Zedekiah in the plains of Jericho (2 Kings 25:5).',
      'He is brought to the king of Babylon at Riblah (2 Kings 25:6).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 35.9, y: 84, lat: 31.78, lon: 35.23 },
      { ancient: 'Plains of Jericho', modern: 'Jericho valley', x: 40.8, y: 82, lat: 31.86, lon: 35.46 },
      { ancient: 'Riblah', modern: 'Riblah, Syria', x: 64.1, y: 16, lat: 34.45, lon: 36.55 }
    ],
    steps: [
      { label: 'Flight by night', ref: '2 Kings 25:4', copy: 'The soldiers slip out by the gate toward the Arabah.', miles: 18, at: 1 },
      { label: 'Caught near Jericho', ref: '2 Kings 25:5', copy: 'The Chaldean army overtakes the king in the plains of Jericho.', miles: 0, at: 1 },
      { label: 'Brought to Riblah', ref: '2 Kings 25:6', copy: 'He is taken to Nebuchadnezzar, who passes sentence on him.', miles: 210, at: 2 },
      { label: 'Blinded and bound', ref: '2 Kings 25:7', copy: 'His sons are killed, his eyes put out, and he is bound in chains.', miles: 0, at: 2 }
    ]
  },
  {
    id: 'jeremiah-to-egypt',
    title: 'Jeremiah Taken to Egypt',
    subtitle: 'The remnant flees to Tahpanhes against the word',
    certainty: 'Approximate route',
    refs: [
      { book: 'JER', chFrom: 43, chTo: 43 }
    ],
    distance: 280,
    mode: 'A fearful migration',
    days: 'A long flight south',
    modern: 'The Judean hills across Sinai to the Nile Delta',
    note: 'Tahpanhes was a fortress city in the eastern Nile Delta.',
    sources: [
      'The remnant takes everyone to the land of Egypt (Jeremiah 43:5).',
      'They take Jeremiah and Baruch with them (Jeremiah 43:6).',
      'They come to Tahpanhes (Jeremiah 43:7).'
    ],
    points: [
      { ancient: 'Mizpah', modern: 'Tell en-Nasbeh (likely)', x: 85, y: 15, lat: 31.83, lon: 35.18 },
      { ancient: 'Geruth Chimham', modern: 'near Bethlehem (site unknown)', x: 85, y: 24, lat: 31.7, lon: 35.2 },
      { ancient: 'Tahpanhes', modern: 'Tell Defenneh, Egypt', x: 15, y: 85, lat: 30.85, lon: 32.18 }
    ],
    steps: [
      { label: 'Toward Egypt', ref: 'Jeremiah 41:16-18', copy: 'After Gedaliah is murdered, Johanan leads the survivors from Mizpah to Geruth Chimham near Bethlehem, afraid of Babylon.', miles: 10, at: 1 },
      { label: 'Ask the Lord', ref: 'Jeremiah 42:1-22', copy: 'They beg Jeremiah to pray. The answer: stay in the land, and do not go to Egypt.', at: 1 },
      { label: 'Refusing the word', ref: 'Jeremiah 43:1-7', copy: 'They call it a lie and take the whole remnant, Jeremiah and Baruch too, into Egypt as far as Tahpanhes.', miles: 220, at: 2 },
      { label: 'Stones in the pavement', ref: 'Jeremiah 43:8-13', copy: 'Jeremiah buries large stones at Pharaoh\'s palace: Nebuchadnezzar will set his throne over them.', at: 2 }
    ]
  },
  {
    id: 'jonah-flees-tarshish',
    title: 'Jonah Flees to Tarshish',
    subtitle: 'Down to Joppa and out to sea away from God',
    certainty: 'Approximate route',
    refs: [
      { book: 'JON', chFrom: 1, chTo: 1 }
    ],
    distance: 600,
    mode: 'By ship',
    days: 'A flight cut short by a storm',
    modern: 'Joppa out into the open Mediterranean',
    note: 'Tarshish lay far to the west, often linked with Tartessus in Spain; the ship never got there. Where the storm struck is not recorded.',
    sources: [
      'Jonah goes down to Joppa and boards a ship for Tarshish (Jonah 1:3).',
      'A great storm threatens the ship (Jonah 1:4).',
      'A great fish swallows him three days and nights (Jonah 1:17).'
    ],
    points: [
      { ancient: 'Joppa', modern: 'Jaffa, Israel', x: 85, y: 85, lat: 32.05, lon: 34.75 },
      { ancient: 'Out at sea', modern: 'the Mediterranean (spot unknown)', x: 15, y: 15, lat: 32.7, lon: 33.6 }
    ],
    steps: [
      { label: 'Down to Joppa', ref: 'Jonah 1:1-3', copy: 'Told to go to Nineveh, Jonah runs the other way. At Joppa he pays the fare for a ship bound for Tarshish.', at: 0 },
      { label: 'The great storm', ref: 'Jonah 1:4-6', copy: 'The Lord hurls a great wind on the sea, and the ship is about to break apart. Jonah sleeps below.', at: 1, by: 'sea' },
      { label: 'The lot falls on Jonah', ref: 'Jonah 1:7-12', copy: 'The sailors cast lots, and Jonah tells them to throw him into the sea.', at: 1 },
      { label: 'Cast into the sea', ref: 'Jonah 1:15-16', copy: 'They throw him overboard and the sea grows calm.', at: 1 },
      { label: 'The great fish', ref: 'Jonah 1:17', copy: 'The Lord appoints a great fish to swallow Jonah, and he is inside it three days and three nights.', at: 1 }
    ]
  },
  {
    id: 'daniel-exile-babylon',
    title: 'Daniel Taken to Babylon',
    subtitle: 'From Jerusalem into exile in the land of Shinar',
    certainty: 'Approximate route',
    refs: [
      { book: 'DAN', chFrom: 1, chTo: 1 }
    ],
    distance: 900,
    mode: 'Captives on the long road',
    days: 'The road of exile',
    modern: 'Jerusalem up the Fertile Crescent to Iraq',
    note: 'Daniel doesn\'t record the road. Travelers usually went north around the desert, roughly 900 miles.',
    sources: [
      'Nebuchadnezzar besieges Jerusalem (Daniel 1:1).',
      'He carries the vessels of God’s house to Shinar (Daniel 1:2).',
      'Daniel and his friends are chosen for the king’s service (Daniel 1:6).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 15, y: 85, lat: 31.78, lon: 35.23 },
      { ancient: 'Babylon (Shinar)', modern: 'near Hillah, Iraq', x: 85, y: 15, lat: 32.54, lon: 44.42 }
    ],
    steps: [
      { label: 'Jerusalem besieged', ref: 'Daniel 1:1', copy: 'In the third year of Jehoiakim, Nebuchadnezzar comes against Jerusalem and besieges it.', at: 0 },
      { label: 'Vessels to Shinar', ref: 'Daniel 1:2', copy: 'The Lord gives Jehoiakim into his hand, and he carries temple vessels to the land of Shinar.', miles: 900, at: 1 },
      { label: 'Chosen youths', ref: 'Daniel 1:3-5', copy: 'Young men of Israel\'s royal and noble families are chosen to learn the language and literature of the Chaldeans.', at: 1 },
      { label: 'Daniel among them', ref: 'Daniel 1:6-7', copy: 'Daniel, Hananiah, Mishael and Azariah are among them, and they are given new names.', at: 1 }
    ]
  },
  {
    id: 'mary-visits-elizabeth',
    title: 'Mary Visits Elizabeth',
    subtitle: 'From Nazareth to the hill country of Judah',
    certainty: 'Approximate route',
    refs: [
      { book: 'LUK', chFrom: 1, chTo: 1 }
    ],
    distance: 80,
    mode: 'Walking with haste',
    days: 'A journey of joy',
    modern: 'Galilee down to the Judean hills near Jerusalem',
    note: 'The unnamed town of Judah is traditionally Ein Karem near Jerusalem.',
    sources: [
      'Mary goes with haste to a town in the hill country of Judah (Luke 1:39).',
      'The baby leaps in Elizabeth’s womb (Luke 1:41).',
      'Mary sings the Magnificat (Luke 1:46).'
    ],
    points: [
      { ancient: 'Nazareth', modern: 'Nazareth, Israel', x: 54.3, y: 16, lat: 32.7, lon: 35.3 },
      { ancient: 'Hill country of Judah', modern: 'Ein Karem area', x: 45.7, y: 84, lat: 31.77, lon: 35.16 }
    ],
    steps: [
      { label: 'Going with haste', ref: 'Luke 1:39-40', copy: 'Mary hurries to a town in the hill country of Judah and greets Elizabeth.', miles: 70, at: 1 },
      { label: 'The baby leaps', ref: 'Luke 1:41-45', copy: 'At Mary\'s greeting the baby leaps in Elizabeth\'s womb, and Elizabeth is filled with the Holy Spirit.', at: 1 },
      { label: 'Mary\'s song', ref: 'Luke 1:46-55', copy: 'Mary praises God: “My soul magnifies the Lord.”', at: 1 },
      { label: 'Three months, then home', ref: 'Luke 1:56', copy: 'Mary stays about three months, then returns home.', miles: 70, at: 0 }
    ]
  },
  {
    id: 'presentation-temple',
    title: 'Presented at the Temple',
    subtitle: 'From Bethlehem to Jerusalem to meet Simeon and Anna',
    certainty: 'Well attested',
    refs: [
      { book: 'LUK', chFrom: 2, chTo: 2 }
    ],
    distance: 6,
    mode: 'Walking',
    days: 'A short journey of devotion',
    modern: 'Bethlehem up to the Jerusalem temple',
    note: 'The temple and Bethlehem are securely located, a short walk apart.',
    sources: [
      'They bring him to Jerusalem to present him to the Lord (Luke 2:22).',
      'Simeon waits for the consolation of Israel (Luke 2:25).',
      'Anna gives thanks and speaks of the child (Luke 2:38).'
    ],
    points: [
      { ancient: 'Bethlehem', modern: 'Bethlehem', x: 37.3, y: 84, lat: 31.7, lon: 35.2 },
      { ancient: 'Jerusalem (temple)', modern: 'Temple Mount', x: 62.7, y: 16, lat: 31.78, lon: 35.235 }
    ],
    steps: [
      { label: 'Up to the temple', ref: 'Luke 2:22', copy: 'They bring the child to present him to the Lord.', miles: 6, at: 1 },
      { label: 'Simeon waiting', ref: 'Luke 2:25', copy: 'A righteous man awaits the consolation of Israel.', miles: 0, at: 1 },
      { label: 'Nunc Dimittis', ref: 'Luke 2:28', copy: 'Simeon takes him in his arms and blesses God.', miles: 0, at: 1 },
      { label: 'Anna gives thanks', ref: 'Luke 2:38', copy: 'The aged prophetess speaks of him to all who wait.', miles: 0, at: 1 }
    ]
  },
  {
    id: 'widow-of-nain',
    title: 'The Widow of Nain',
    subtitle: 'Jesus comes to Nain and raises a widow’s only son',
    certainty: 'Approximate route',
    refs: [
      { book: 'LUK', chFrom: 7, chTo: 7 }
    ],
    distance: 25,
    mode: 'Walking with a crowd',
    days: 'A day of compassion',
    modern: 'Capernaum south to the village of Nain',
    note: 'Nain sits on the slope of the hill of Moreh, securely located.',
    sources: [
      'Jesus goes to a town called Nain with his disciples (Luke 7:11).',
      'A widow’s only son is being carried out dead (Luke 7:12).',
      'He says, "Young man, arise" (Luke 7:14).'
    ],
    points: [
      { ancient: 'Capernaum', modern: 'Capernaum, Sea of Galilee', x: 76.8, y: 16, lat: 32.88, lon: 35.575 },
      { ancient: 'Nain', modern: 'Nein, Israel', x: 23.2, y: 84, lat: 32.64, lon: 35.35 }
    ],
    steps: [
      { label: 'On the way to Nain', ref: 'Luke 7:11', copy: 'A great crowd goes with Jesus toward the town.', miles: 23, at: 1 },
      { label: 'A funeral at the gate', ref: 'Luke 7:12', copy: 'A dead man is carried out, his mother a widow.', miles: 0, at: 1 },
      { label: '"Young man, arise"', ref: 'Luke 7:14', copy: 'Jesus touches the bier and speaks, and the dead man sits up.', miles: 0, at: 1 },
      { label: 'Fear and praise', ref: 'Luke 7:16', copy: 'Fear seizes them all and they glorify God.', miles: 0, at: 1 }
    ]
  },
  {
    id: 'ten-lepers',
    title: 'The Ten Lepers',
    subtitle: 'Healed on the road between Samaria and Galilee',
    certainty: 'Approximate route',
    refs: [
      { book: 'LUK', chFrom: 17, chTo: 17 }
    ],
    distance: 40,
    mode: 'Walking toward Jerusalem',
    days: 'On the road south',
    modern: 'The borderlands between Samaria and Galilee',
    note: 'Jesus travels the Samaria–Galilee border on the way to Jerusalem.',
    sources: [
      'He passes between Samaria and Galilee (Luke 17:11).',
      'Ten lepers cry, "Master, have mercy" (Luke 17:13).',
      'One, a Samaritan, returns to give thanks (Luke 17:16).'
    ],
    points: [
      { ancient: 'A village between Samaria and Galilee', modern: 'northern West Bank hills (spot unknown)', x: 15, y: 85, lat: 32.45, lon: 35.3 }
    ],
    steps: [
      { label: 'On the border road', ref: 'Luke 17:11', copy: 'Jesus passes along between Samaria and Galilee.', miles: 5, at: 0 },
      { label: 'Ten cry for mercy', ref: 'Luke 17:13', copy: 'Ten lepers stand at a distance and lift their voices.', miles: 0, at: 0 },
      { label: 'Cleansed as they go', ref: 'Luke 17:14', copy: '"Go, show yourselves to the priests," and they are cleansed.', miles: 0, at: 0 },
      { label: 'One returns', ref: 'Luke 17:16', copy: 'A Samaritan falls at his feet, giving thanks.', miles: 0, at: 0 }
    ]
  },
  {
    id: 'jesus-feast-tabernacles',
    title: 'Up to the Feast in Secret',
    subtitle: 'Jesus goes to Jerusalem for the Feast of Tabernacles',
    certainty: 'Approximate route',
    refs: [
      { book: 'JHN', chFrom: 7, chTo: 7 }
    ],
    distance: 80,
    mode: 'Walking, privately',
    days: 'During the autumn feast',
    modern: 'Galilee up to Jerusalem',
    note: 'Jesus goes up not publicly but in private, then teaches at the temple.',
    sources: [
      'He goes up to the feast, not publicly but in private (John 7:10).',
      'Midway through the feast he teaches in the temple (John 7:14).',
      '"If anyone thirsts, let him come to me and drink" (John 7:37).'
    ],
    points: [
      { ancient: 'Galilee', modern: 'Sea of Galilee region', x: 56.2, y: 16, lat: 32.8, lon: 35.45 },
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 43.8, y: 84, lat: 31.78, lon: 35.23 }
    ],
    steps: [
      { label: 'Going up in private', ref: 'John 7:10', copy: 'After his brothers go, Jesus also goes up, but quietly.', miles: 75, at: 1 },
      { label: 'Teaching at the feast', ref: 'John 7:14', copy: 'Midway through the feast he begins teaching in the temple.', miles: 0, at: 1 },
      { label: 'Rivers of living water', ref: 'John 7:37', copy: 'On the last day he cries out the invitation to come and drink.', miles: 0, at: 1 },
      { label: 'A division', ref: 'John 7:43', copy: 'The crowd is divided over who he is.', miles: 0, at: 1 }
    ]
  },
  {
    id: 'blind-bartimaeus-jericho',
    title: 'Blind Bartimaeus',
    subtitle: 'Healed by the road as Jesus leaves Jericho',
    certainty: 'Approximate route',
    refs: [
      { book: 'MRK', chFrom: 10, chTo: 10 }
    ],
    distance: 16,
    mode: 'Walking with a crowd',
    days: 'On the way up to Jerusalem',
    modern: 'Jericho climbing toward Jerusalem',
    note: 'Bartimaeus sits by the Jericho road on the final ascent to Jerusalem.',
    sources: [
      'Leaving Jericho, blind Bartimaeus sits by the road (Mark 10:46).',
      'He cries, "Jesus, Son of David, have mercy" (Mark 10:47).',
      '"Your faith has made you well," and he follows on the way (Mark 10:52).'
    ],
    points: [
      { ancient: 'Jericho', modern: 'Jericho, West Bank', x: 84, y: 26.7, lat: 31.87, lon: 35.44 },
      { ancient: 'Road to Jerusalem', modern: 'Judean ascent', x: 16, y: 73.3, lat: 31.8, lon: 35.32 }
    ],
    steps: [
      { label: 'By the roadside', ref: 'Mark 10:46', copy: 'Blind Bartimaeus is begging beside the road out of Jericho.', miles: 1, at: 0 },
      { label: 'Son of David', ref: 'Mark 10:47', copy: 'He cries out all the more for mercy.', miles: 0, at: 0 },
      { label: '"What do you want?"', ref: 'Mark 10:51', copy: '"Rabbi, let me recover my sight."', miles: 0, at: 0 },
      { label: 'Following on the way', ref: 'Mark 10:52', copy: 'Immediately he sees and follows Jesus up the road.', miles: 14, at: 1 }
    ]
  },
  {
    id: 'great-commission-galilee',
    title: 'The Great Commission',
    subtitle: 'The eleven go to the mountain in Galilee',
    certainty: 'Approximate route',
    refs: [
      { book: 'MAT', chFrom: 28, chTo: 28 }
    ],
    distance: 75,
    mode: 'Walking',
    days: 'After the resurrection',
    modern: 'Jerusalem back up to a Galilean mountain',
    note: 'The risen Jesus directs the disciples to a mountain in Galilee.',
    sources: [
      'The angel says he is going before them to Galilee (Matthew 28:7).',
      'The eleven go to the mountain Jesus appointed (Matthew 28:16).',
      '"Go and make disciples of all nations" (Matthew 28:19).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 42.4, y: 84, lat: 31.78, lon: 35.23 },
      { ancient: 'Mountain in Galilee', modern: 'Galilee highlands', x: 57.6, y: 16, lat: 32.8, lon: 35.5 }
    ],
    steps: [
      { label: 'Sent to Galilee', ref: 'Matthew 28:5-7', copy: 'At the empty tomb the angel tells the women that Jesus is going ahead of them to Galilee.', at: 0 },
      { label: 'On the mountain', ref: 'Matthew 28:16', copy: 'The eleven disciples go to the mountain in Galilee where Jesus had told them to go.', miles: 70, at: 1 },
      { label: 'Worship and doubt', ref: 'Matthew 28:17', copy: 'When they see him they worship him, but some doubt.', at: 1 },
      { label: 'All authority', ref: 'Matthew 28:18-20', copy: '“Go and make disciples of all nations, baptizing them,” and he is with them always.', at: 1 }
    ]
  },
  {
    id: 'peter-lydda-joppa',
    title: 'Peter at Lydda and Joppa',
    subtitle: 'Healing Aeneas and raising Tabitha on the coastal plain',
    certainty: 'Approximate route',
    refs: [
      { book: 'ACT', chFrom: 9, chTo: 9 }
    ],
    distance: 12,
    mode: 'Walking the plain',
    days: 'Two coastal miracles',
    modern: 'The Israeli coastal plain from Lod to Jaffa',
    note: 'Lydda and Joppa are securely located on the coastal plain.',
    sources: [
      'Peter comes to the saints at Lydda and heals Aeneas (Acts 9:32-34).',
      'The disciples at Joppa send for him (Acts 9:38).',
      '"Tabitha, arise," and she opens her eyes (Acts 9:40).'
    ],
    points: [
      { ancient: 'Lydda', modern: 'Lod, Israel', x: 84, y: 78.6, lat: 31.95, lon: 34.89 },
      { ancient: 'Joppa', modern: 'Jaffa, Israel', x: 16, y: 21.4, lat: 32.05, lon: 34.75 }
    ],
    steps: [
      { label: 'Aeneas healed', ref: 'Acts 9:34', copy: '"Jesus Christ heals you; rise and make your bed."', miles: 0, at: 0 },
      { label: 'Sent for from Joppa', ref: 'Acts 9:38', copy: 'The disciples urge Peter to come without delay.', miles: 11, at: 1 },
      { label: '"Tabitha, arise"', ref: 'Acts 9:40', copy: 'Peter prays, and the dead woman opens her eyes.', miles: 0, at: 1 },
      { label: 'Many believe', ref: 'Acts 9:42', copy: 'It becomes known and many believe in the Lord.', miles: 0, at: 1 }
    ]
  },
  {
    id: 'herod-agrippa-caesarea',
    title: 'Herod\'s Death at Caesarea',
    subtitle: 'Herod Agrippa goes down from Judea to Caesarea',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 12, chTo: 12 }
    ],
    distance: 65,
    mode: 'Royal journey',
    days: 'A king’s downfall',
    modern: 'Jerusalem down to the coast at Caesarea',
    note: 'Caesarea was the Roman seat of government on the coast.',
    sources: [
      'Herod goes down from Judea to Caesarea (Acts 12:19).',
      'He addresses the people in royal robes (Acts 12:21).',
      'An angel strikes him and he dies (Acts 12:23).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 63.6, y: 84, lat: 31.78, lon: 35.23 },
      { ancient: 'Caesarea', modern: 'Caesarea, Israel', x: 36.4, y: 16, lat: 32.5, lon: 34.89 }
    ],
    steps: [
      { label: 'Down to Caesarea', ref: 'Acts 12:19', copy: 'Herod leaves Judea and stays at Caesarea.', miles: 65, at: 1 },
      { label: 'The royal address', ref: 'Acts 12:21', copy: 'In royal robes he delivers an oration to the people.', miles: 0, at: 1 },
      { label: '"The voice of a god"', ref: 'Acts 12:22', copy: 'The crowd shouts that it is a god, not a man.', miles: 0, at: 1 },
      { label: 'Struck by an angel', ref: 'Acts 12:23', copy: 'Because he does not give God glory, he is struck down.', miles: 0, at: 1 }
    ]
  },
  {
    id: 'paul-cyprus',
    title: 'Paul on Cyprus',
    subtitle: 'The first missionary leg from Antioch across Cyprus',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 13, chTo: 13 }
    ],
    distance: 200,
    mode: 'Sailing and walking',
    days: 'The first journey begins',
    modern: 'Antioch by sea to Cyprus',
    note: 'Barnabas and Saul are sent out by the Spirit through the island of Cyprus.',
    sources: [
      'The Spirit sends them down to Seleucia, then by ship to Cyprus (Acts 13:4).',
      'They proclaim the word at Salamis (Acts 13:5).',
      'At Paphos the proconsul Sergius Paulus believes (Acts 13:7,12).'
    ],
    points: [
      { ancient: 'Antioch', modern: 'Antakya, Turkey', x: 84, y: 33.9, lat: 36.2, lon: 36.16 },
      { ancient: 'Seleucia', modern: 'Samandağ, Turkey', x: 79.8, y: 35.6, lat: 36.12, lon: 35.93 },
      { ancient: 'Salamis', modern: 'Cyprus (east)', x: 43, y: 56.6, lat: 35.18, lon: 33.9 },
      { ancient: 'Paphos', modern: 'Cyprus (west)', x: 16, y: 66.1, lat: 34.75, lon: 32.41 }
    ],
    steps: [
      { label: 'Down to the sea', ref: 'Acts 13:4', copy: 'Sent out by the Holy Spirit, Barnabas and Saul go down to Seleucia to sail for Cyprus.', miles: 16, at: 1 },
      { label: 'Salamis synagogues', ref: 'Acts 13:5', copy: 'At Salamis they proclaim the word of God in the Jewish synagogues.', miles: 125, at: 2, by: 'sea' },
      { label: 'Elymas at Paphos', ref: 'Acts 13:6-11', copy: 'Across the island at Paphos, the sorcerer Elymas opposes them and is struck blind.', miles: 90, at: 3 },
      { label: 'The proconsul believes', ref: 'Acts 13:12', copy: 'Sergius Paulus believes, astonished at the teaching about the Lord.', at: 3 }
    ]
  },
  {
    id: 'paul-pisidian-antioch',
    title: 'Paul at Pisidian Antioch',
    subtitle: 'From Paphos to Perga and up to the highlands',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 13, chTo: 13 }
    ],
    distance: 180,
    mode: 'Sailing and walking',
    days: 'Inland into Asia Minor',
    modern: 'Cyprus to the mountains of southern Turkey',
    note: 'John Mark turns back at Perga; Paul preaches in the synagogue at Antioch.',
    sources: [
      'They sail from Paphos to Perga, where John leaves them (Acts 13:13).',
      'They go on to Antioch in Pisidia (Acts 13:14).',
      'Paul preaches and the Gentiles rejoice (Acts 13:16,48).'
    ],
    points: [
      { ancient: 'Paphos', modern: 'Cyprus (west)', x: 62, y: 84, lat: 34.75, lon: 32.41 },
      { ancient: 'Perga', modern: 'Perge, Turkey', x: 38, y: 41.8, lat: 36.96, lon: 30.85 },
      { ancient: 'Pisidian Antioch', modern: 'Yalvaç, Turkey', x: 43.2, y: 16, lat: 38.31, lon: 31.19 }
    ],
    steps: [
      { label: 'John turns back', ref: 'Acts 13:13', copy: 'At Perga, John Mark leaves and returns to Jerusalem.', miles: 130, at: 1, by: 'sea' },
      { label: 'Up to Antioch', ref: 'Acts 13:14', copy: 'They go on to Pisidian Antioch and enter the synagogue.', miles: 90, at: 2 },
      { label: 'Paul preaches', ref: 'Acts 13:16', copy: 'He stands and tells Israel’s story leading to Jesus.', miles: 0, at: 2 },
      { label: 'The Gentiles rejoice', ref: 'Acts 13:48', copy: 'The Gentiles are glad and glorify the word of the Lord.', miles: 0, at: 2 }
    ]
  },
  {
    id: 'paul-lystra-stoned',
    title: 'Paul Stoned at Lystra',
    subtitle: 'From Iconium to Lystra and on to Derbe',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 14, chTo: 14 }
    ],
    distance: 90,
    mode: 'Walking',
    days: 'Mid-journey trials',
    modern: 'The plains of south-central Turkey',
    note: 'At Lystra the crowd first hails them as gods, then stones Paul.',
    sources: [
      'They flee to Lystra and Derbe and preach (Acts 14:6).',
      'The crowds call them Hermes and Zeus (Acts 14:11).',
      'Paul is stoned and dragged out as dead (Acts 14:19).'
    ],
    points: [
      { ancient: 'Iconium', modern: 'Konya, Turkey', x: 19.3, y: 22.8, lat: 37.87, lon: 32.49 },
      { ancient: 'Lystra', modern: 'Hatunsaray area', x: 16, y: 53.1, lat: 37.58, lon: 32.45 },
      { ancient: 'Derbe', modern: 'Kerti Hüyük', x: 84, y: 77.2, lat: 37.35, lon: 33.27 }
    ],
    steps: [
      { label: 'On to Lystra', ref: 'Acts 14:6', copy: 'They flee to Lystra and Derbe and keep preaching.', miles: 25, at: 1 },
      { label: 'Hailed as gods', ref: 'Acts 14:11', copy: 'After a healing the crowds call them Hermes and Zeus.', miles: 0, at: 1 },
      { label: 'Stoned and left', ref: 'Acts 14:19', copy: 'Paul is stoned and dragged out, supposed to be dead.', miles: 0, at: 1 },
      { label: 'Rising for Derbe', ref: 'Acts 14:20', copy: 'He gets up and the next day goes on to Derbe.', miles: 40, at: 2 }
    ]
  },
  {
    id: 'paul-first-return',
    title: 'Strengthening the Churches',
    subtitle: 'Retracing the first journey home to Antioch',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 14, chTo: 14 }
    ],
    distance: 350,
    mode: 'Walking and sailing',
    days: 'The return leg',
    modern: 'South-central Turkey back to Antioch',
    note: 'They revisit the new churches, appoint elders, and sail home from Attalia.',
    sources: [
      'They return through Lystra, Iconium, and Antioch strengthening the disciples (Acts 14:21-22).',
      'They go down to Attalia (Acts 14:25).',
      'They sail back to Antioch, where they had been commended (Acts 14:26).'
    ],
    points: [
      { ancient: 'Derbe', modern: 'Kerti Hüyük, Turkey', x: 48, y: 47, lat: 37.35, lon: 33.27 },
      { ancient: 'Lystra', modern: 'Hatunsaray, Turkey', x: 37, y: 39, lat: 37.58, lon: 32.45 },
      { ancient: 'Iconium', modern: 'Konya, Turkey', x: 38, y: 30, lat: 37.87, lon: 32.49 },
      { ancient: 'Pisidian Antioch', modern: 'Yalvaç, Turkey', x: 21, y: 15, lat: 38.31, lon: 31.19 },
      { ancient: 'Perga', modern: 'near Antalya, Turkey', x: 17, y: 60, lat: 36.96, lon: 30.85 },
      { ancient: 'Attalia', modern: 'Antalya, Turkey', x: 15, y: 62, lat: 36.88, lon: 30.7 },
      { ancient: 'Antioch (Syria)', modern: 'Antakya, Turkey', x: 85, y: 85, lat: 36.2, lon: 36.16 }
    ],
    steps: [
      { label: 'Strengthening souls', ref: 'Acts 14:21-22', copy: 'Back in Lystra they encourage the disciples: “We must endure many hardships to enter the kingdom of God.”', miles: 55, at: 1 },
      { label: 'Back through Iconium', ref: 'Acts 14:21-22', copy: 'They strengthen the believers in Iconium as well.', miles: 20, at: 2 },
      { label: 'Elders appointed', ref: 'Acts 14:21-23', copy: 'In Pisidian Antioch they appoint elders in each church with prayer and fasting.', miles: 85, at: 3 },
      { label: 'Preaching in Perga', ref: 'Acts 14:24-25', copy: 'They pass through Pisidia and Pamphylia and speak the word in Perga.', miles: 100, at: 4 },
      { label: 'Down to Attalia', ref: 'Acts 14:25', copy: 'They go down to the port of Attalia.', miles: 10, at: 5 },
      { label: 'Home to Antioch', ref: 'Acts 14:26-28', copy: 'They sail back to Antioch and report all that God has done through them.', miles: 330, at: 6, by: 'sea' }
    ]
  },
  {
    id: 'paul-thessalonica-berea',
    title: 'Thessalonica and Berea',
    subtitle: 'From Philippi along the Egnatian Way',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 17, chTo: 17 }
    ],
    distance: 120,
    mode: 'Walking the Roman road',
    days: 'Through Macedonia',
    modern: 'Northern Greece along the old highway',
    note: 'The Bereans are noble, examining the Scriptures daily.',
    sources: [
      'Through Amphipolis and Apollonia to Thessalonica (Acts 17:1).',
      'Paul reasons in the synagogue three Sabbaths (Acts 17:2).',
      'The believers send them by night to Berea (Acts 17:10).'
    ],
    points: [
      { ancient: 'Philippi', modern: 'Filippoi, Greece', x: 84, y: 39.5, lat: 41.01, lon: 24.29 },
      { ancient: 'Thessalonica', modern: 'Thessaloniki, Greece', x: 40.1, y: 55.4, lat: 40.64, lon: 22.94 },
      { ancient: 'Berea', modern: 'Veria, Greece', x: 16, y: 60.5, lat: 40.52, lon: 22.2 }
    ],
    steps: [
      { label: 'To Thessalonica', ref: 'Acts 17:1', copy: 'They travel the road to the city with a synagogue.', miles: 90, at: 1 },
      { label: 'Three Sabbaths', ref: 'Acts 17:2', copy: 'Paul reasons from the Scriptures that Jesus is the Christ.', miles: 0, at: 1 },
      { label: 'An uproar', ref: 'Acts 17:5', copy: 'A jealous mob sets the city in turmoil.', miles: 0, at: 1 },
      { label: 'Sent to Berea', ref: 'Acts 17:10', copy: 'The brothers send them on, and the Bereans search the word.', miles: 30, at: 2 }
    ]
  },
  {
    id: 'paul-corinth-cenchreae',
    title: 'From Corinth to Antioch',
    subtitle: 'Closing the second journey by Ephesus and Caesarea',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 18, chTo: 18 }
    ],
    distance: 900,
    mode: 'Sailing',
    days: 'The long voyage home',
    modern: 'Greece across the sea to the Levant',
    note: 'Paul sails from Cenchreae, stops at Ephesus, and lands at Caesarea.',
    sources: [
      'Paul stays a year and a half in Corinth (Acts 18:11).',
      'He sails from Cenchreae, having cut his hair for a vow (Acts 18:18).',
      'He lands at Caesarea and goes up to greet the church (Acts 18:22).'
    ],
    points: [
      { ancient: 'Corinth', modern: 'Ancient Corinth, Greece', x: 15, y: 15, lat: 37.91, lon: 22.88 },
      { ancient: 'Cenchreae', modern: 'Kechries, Greece', x: 16, y: 16, lat: 37.88, lon: 22.99 },
      { ancient: 'Ephesus', modern: 'Selçuk, Turkey', x: 39, y: 15, lat: 37.94, lon: 27.34 },
      { ancient: 'Caesarea', modern: 'Caesarea, Israel', x: 78, y: 85, lat: 32.5, lon: 34.89 },
      { ancient: 'Antioch', modern: 'Antakya, Turkey', x: 85, y: 37, lat: 36.2, lon: 36.16 }
    ],
    steps: [
      { label: 'A year and a half', ref: 'Acts 18:11', copy: 'Paul stays in Corinth a year and a half, teaching the word of God.', at: 0 },
      { label: 'Sailing from Cenchreae', ref: 'Acts 18:18', copy: 'He has his hair cut because of a vow and sets sail for Syria with Priscilla and Aquila.', miles: 6, at: 1 },
      { label: 'A stop at Ephesus', ref: 'Acts 18:19-21', copy: 'He reasons with the Jews in the synagogue and promises to return, if God wills.', miles: 250, at: 2, by: 'sea' },
      { label: 'Up to greet the church', ref: 'Acts 18:22', copy: 'He lands at Caesarea and goes up to greet the church.', miles: 620, at: 3, by: 'sea' },
      { label: 'Down to Antioch', ref: 'Acts 18:22', copy: 'Then he goes down to Antioch.', miles: 300, at: 4 }
    ]
  },
  {
    id: 'paul-troas-miletus',
    title: 'Troas to Miletus',
    subtitle: 'Coastal sailing and the farewell to the Ephesian elders',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 20, chTo: 20 }
    ],
    distance: 140,
    mode: 'Sailing the Aegean coast',
    days: 'The journey toward Jerusalem',
    modern: 'The west coast of Turkey',
    note: 'At Miletus Paul calls the elders of Ephesus for a farewell.',
    sources: [
      'At Troas Eutychus falls and is raised (Acts 20:9-10).',
      'Paul goes by land to Assos to meet the ship (Acts 20:13).',
      'From Miletus he sends for the Ephesian elders (Acts 20:17).'
    ],
    points: [
      { ancient: 'Troas', modern: 'Dalyan, Turkey', x: 36.6, y: 16, lat: 39.75, lon: 26.16 },
      { ancient: 'Assos', modern: 'Behramkale, Turkey', x: 40.9, y: 24, lat: 39.49, lon: 26.34 },
      { ancient: 'Mitylene', modern: 'Lesbos, Greece', x: 45.9, y: 35.6, lat: 39.11, lon: 26.55 },
      { ancient: 'Miletus', modern: 'Balat, Turkey', x: 63.4, y: 84, lat: 37.53, lon: 27.28 }
    ],
    steps: [
      { label: 'Eutychus raised', ref: 'Acts 20:7-12', copy: 'Eutychus falls from a window during Paul\'s long talk; Paul embraces him, and he is taken home alive.', at: 0 },
      { label: 'Walking to Assos', ref: 'Acts 20:13-14', copy: 'Paul goes on foot while the others sail, and they take him aboard at Assos.', miles: 30, at: 1 },
      { label: 'Mitylene', ref: 'Acts 20:14', copy: 'They sail on to Mitylene.', miles: 45, at: 2, by: 'sea' },
      { label: 'The elders summoned', ref: 'Acts 20:15-17', copy: 'Past Chios and Samos they reach Miletus, and Paul sends for the elders of Ephesus.', miles: 130, at: 3, by: 'sea' }
    ]
  },
  {
    id: 'paul-tyre-caesarea',
    title: 'The Voyage to Caesarea',
    subtitle: 'Sailing past Cyprus to Tyre, Ptolemais, and Caesarea',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 21, chTo: 21 }
    ],
    distance: 400,
    mode: 'Sailing',
    days: 'The last leg before Jerusalem',
    modern: 'SW Turkey down the Levant coast',
    note: 'At Caesarea Agabus binds himself with Paul’s belt to warn him.',
    sources: [
      'They sail past Cyprus to Syria, landing at Tyre (Acts 21:3).',
      'The disciples warn Paul not to go to Jerusalem (Acts 21:4).',
      'At Caesarea they stay with Philip the evangelist (Acts 21:8).'
    ],
    points: [
      { ancient: 'Patara', modern: 'Gelemiş, Turkey', x: 16, y: 23.6, lat: 36.27, lon: 29.31 },
      { ancient: 'Tyre', modern: 'Tyre, Lebanon', x: 84, y: 65.6, lat: 33.27, lon: 35.2 },
      { ancient: 'Ptolemais', modern: 'Acre, Israel', x: 82.5, y: 70.5, lat: 32.92, lon: 35.07 },
      { ancient: 'Caesarea', modern: 'Caesarea, Israel', x: 80.4, y: 76.4, lat: 32.5, lon: 34.89 }
    ],
    steps: [
      { label: 'Past Cyprus to Tyre', ref: 'Acts 21:3', copy: 'They sail past Cyprus and land at Tyre, where the ship unloads its cargo.', miles: 400, at: 1, by: 'sea' },
      { label: 'A warning at Tyre', ref: 'Acts 21:4-6', copy: 'Through the Spirit the disciples urge Paul not to go up to Jerusalem.', at: 1 },
      { label: 'Ptolemais', ref: 'Acts 21:7', copy: 'They greet the brothers at Ptolemais and stay a day.', miles: 25, at: 2, by: 'sea' },
      { label: 'Staying with Philip', ref: 'Acts 21:8-9', copy: 'At Caesarea they stay with Philip the evangelist and his four daughters who prophesy.', miles: 35, at: 3 },
      { label: 'Agabus’s belt', ref: 'Acts 21:10-14', copy: 'The prophet Agabus binds his own hands and feet with Paul\'s belt as a sign of what awaits him.', at: 3 }
    ]
  },
  {
    id: 'paul-malta-rome',
    title: 'From Malta to Rome',
    subtitle: 'The final voyage into the imperial capital',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 28, chTo: 28 }
    ],
    distance: 600,
    mode: 'Sailing and the Appian Way',
    days: 'The journey ends at Rome',
    modern: 'Malta up through Italy to Rome',
    note: 'Brothers meet Paul at the Forum of Appius and Three Taverns.',
    sources: [
      'After three months they sail from Malta (Acts 28:11).',
      'By Syracuse and Rhegium they reach Puteoli (Acts 28:12-13).',
      'Brothers meet them, and they come to Rome (Acts 28:15-16).'
    ],
    points: [
      { ancient: 'Malta', modern: 'Malta', x: 57, y: 85, lat: 35.9, lon: 14.4 },
      { ancient: 'Syracuse', modern: 'Siracusa, Italy', x: 77, y: 71, lat: 37.07, lon: 15.29 },
      { ancient: 'Rhegium', modern: 'Reggio Calabria, Italy', x: 85, y: 59, lat: 38.11, lon: 15.65 },
      { ancient: 'Puteoli', modern: 'Pozzuoli, Italy', x: 51, y: 28, lat: 40.82, lon: 14.12 },
      { ancient: 'Forum of Appius', modern: 'Lazio, Italy', x: 26, y: 21, lat: 41.4, lon: 12.99 },
      { ancient: 'Rome', modern: 'Rome, Italy', x: 15, y: 15, lat: 41.9, lon: 12.5 }
    ],
    steps: [
      { label: 'Setting sail', ref: 'Acts 28:11', copy: 'After three months they leave Malta on an Alexandrian ship.', at: 0 },
      { label: 'By Syracuse', ref: 'Acts 28:12', copy: 'They put in at Syracuse and stay three days.', miles: 90, at: 1, by: 'sea' },
      { label: 'Rhegium', ref: 'Acts 28:13', copy: 'From there they sail on to Rhegium.', miles: 80, at: 2, by: 'sea' },
      { label: 'Puteoli', ref: 'Acts 28:13-14', copy: 'With a south wind they reach Puteoli and find brothers there.', miles: 200, at: 3, by: 'sea' },
      { label: 'Met on the road', ref: 'Acts 28:15', copy: 'Believers come out as far as the Forum of Appius and Three Taverns; Paul thanks God and takes courage.', miles: 105, at: 4 },
      { label: 'Arrival at Rome', ref: 'Acts 28:16', copy: 'In Rome, Paul is allowed to live by himself, with a soldier to guard him.', miles: 40, at: 5 }
    ]
  },
  {
    id: 'paul-macedonia-greece',
    title: 'Through Macedonia to Greece',
    subtitle: 'Leaving Ephesus to encourage the churches',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 20, chTo: 20 }
    ],
    distance: 700,
    mode: 'Walking and sailing',
    days: 'Three months in Greece',
    modern: 'Western Turkey across to Greece and back',
    note: 'A plot against Paul makes him return north through Macedonia.',
    sources: [
      'After the uproar Paul leaves for Macedonia (Acts 20:1).',
      'He encourages the believers through the region (Acts 20:2).',
      'He spends three months in Greece, then returns through Macedonia (Acts 20:3).'
    ],
    points: [
      { ancient: 'Ephesus', modern: 'Selçuk, Turkey', x: 84, y: 80.7, lat: 37.94, lon: 27.34 },
      { ancient: 'Macedonia (Philippi)', modern: 'Filippoi, Greece', x: 37, y: 19.3, lat: 41.01, lon: 24.29 },
      { ancient: 'Greece (Corinth)', modern: 'Corinth, Greece', x: 16, y: 80.7, lat: 37.94, lon: 22.93 }
    ],
    steps: [
      { label: 'Leaving Ephesus', ref: 'Acts 20:1', copy: 'After the riot Paul says farewell and sets out for Macedonia.', miles: 350, at: 1 },
      { label: 'Words of encouragement', ref: 'Acts 20:2', copy: 'He travels the region giving the believers much encouragement.', miles: 200, at: 1 },
      { label: 'Three months in Greece', ref: 'Acts 20:3', copy: 'He stays three months, then a plot turns him back north.', miles: 150, at: 2 }
    ]
  },
  {
    id: 'ahab-ramoth-gilead',
    title: 'Ahab\'s Last Battle',
    subtitle: 'From Samaria to Ramoth-gilead against the warning of Micaiah',
    certainty: 'Approximate route',
    refs: [
      { book: '1KI', chFrom: 22, chTo: 22 }
    ],
    distance: 45,
    mode: 'Army on the march',
    days: 'A single fatal battle',
    modern: 'Samaria across the Jordan to Gilead',
    note: 'Ahab disguises himself, but a random arrow finds him at Ramoth-gilead.',
    sources: [
      'Jehoshaphat joins Ahab to take Ramoth-gilead (1 Kings 22:4).',
      'Micaiah foresees Israel scattered like sheep (1 Kings 22:17).',
      'A random arrow strikes Ahab between the armor (1 Kings 22:34).'
    ],
    points: [
      { ancient: 'Samaria', modern: 'Sebastia, West Bank', x: 16, y: 69.5, lat: 32.28, lon: 35.19 },
      { ancient: 'Ramoth-gilead', modern: 'Tell er-Rumeith, near Ramtha (one proposal)', x: 85, y: 15, lat: 32.53, lon: 36 }
    ],
    steps: [
      { label: 'A call to war', ref: '1 Kings 22:2-4', copy: 'At Samaria, Ahab asks Jehoshaphat to go up with him to Ramoth-gilead.', at: 0 },
      { label: 'Micaiah\'s vision', ref: '1 Kings 22:17', copy: '“I saw all Israel scattered on the hills like sheep without a shepherd.”', at: 0 },
      { label: 'Up to battle', ref: '1 Kings 22:29-30', copy: 'The two kings go up to Ramoth-gilead, Ahab in disguise.', miles: 45, at: 1 },
      { label: 'A random arrow', ref: '1 Kings 22:34-35', copy: 'A man draws his bow at random and hits the king between the joints of his armor. He dies that evening.', at: 1 },
      { label: 'Brought to Samaria', ref: '1 Kings 22:37-38', copy: 'He is buried in Samaria, and dogs lick up his blood at the pool, as the Lord had said.', miles: 45, at: 0 }
    ]
  },
  {
    id: 'babel-shinar',
    title: 'The Tower of Babel',
    subtitle: 'A migration east to the plain of Shinar',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 11, chTo: 11 }
    ],
    distance: 600,
    mode: 'Migration on foot',
    days: 'After the flood',
    modern: 'The Ararat highlands down to southern Iraq',
    note: 'Genesis says people journeyed eastward and settled on a plain in Shinar (Babylonia). The city is called Babel.',
    sources: [
      'They migrate from the east and settle in the plain of Shinar (Genesis 11:2).',
      'They build a city and a tower to make a name (Genesis 11:4).',
      'The Lord confuses their language and scatters them (Genesis 11:8-9).'
    ],
    points: [
      { ancient: 'Babel, in Shinar', modern: 'Babylonia, southern Iraq', x: 15, y: 85, lat: 32.54, lon: 44.42 }
    ],
    steps: [
      { label: 'Settling in Shinar', ref: 'Genesis 11:1-2', copy: 'The whole world has one language. Journeying eastward, people find a plain in Shinar and settle there.', at: 0 },
      { label: 'A tower to the heavens', ref: 'Genesis 11:3-4', copy: '“Let us build for ourselves a city with a tower that reaches to the heavens.”', at: 0 },
      { label: 'Languages confused', ref: 'Genesis 11:5-7', copy: 'The Lord comes down and confuses their language so they cannot understand one another.', at: 0 },
      { label: 'Scattered abroad', ref: 'Genesis 11:8-9', copy: 'The Lord scatters them over all the earth, and the city is called Babel.', at: 0 }
    ]
  },
  {
    id: 'abraham-gerar',
    title: 'Abraham at Gerar',
    subtitle: 'Sojourning in the Negev toward the Philistine country',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 20, chTo: 20 }
    ],
    distance: 40,
    mode: 'Caravan with flocks',
    days: 'A season of sojourn',
    modern: 'The Hebron hills down to the western Negev',
    note: 'Gerar lay in the western Negev; Abraham again calls Sarah his sister.',
    sources: [
      'Abraham journeys toward the Negev and sojourns in Gerar (Genesis 20:1).',
      'Abimelech takes Sarah, then God warns him (Genesis 20:2-3).',
      'Abraham prays and God heals Abimelech’s household (Genesis 20:17).'
    ],
    points: [
      { ancient: 'Mamre', modern: 'near Hebron, West Bank', x: 85, y: 15, lat: 31.55, lon: 35.1 },
      { ancient: 'Gerar', modern: 'Tel Haror area', x: 15, y: 85, lat: 31.4, lon: 34.58 }
    ],
    steps: [
      { label: 'Toward the Negev', ref: 'Genesis 20:1', copy: 'Abraham moves into the Negev, between Kadesh and Shur, and stays for a time in Gerar.', miles: 32, at: 1 },
      { label: 'Sarah taken', ref: 'Genesis 20:2', copy: 'Abraham says of Sarah, “She is my sister,” and Abimelech king of Gerar has her brought to him.', at: 1 },
      { label: 'A dream of warning', ref: 'Genesis 20:3-7', copy: 'God comes to Abimelech in a dream: “You are as good as dead,” for she is a married woman.', at: 1 },
      { label: 'Healing through prayer', ref: 'Genesis 20:14-17', copy: 'Abimelech returns Sarah. Abraham prays, and God heals Abimelech and his household.', at: 1 }
    ]
  },
  {
    id: 'hagar-ishmael-cast-out',
    title: 'Hagar and Ishmael Cast Out',
    subtitle: 'Wandering in the wilderness of Beersheba',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 21, chTo: 21 }
    ],
    distance: 25,
    mode: 'Sent away on foot',
    days: 'A desperate wandering',
    modern: 'Beersheba into the surrounding wilderness',
    note: 'God hears the boy and opens Hagar’s eyes to a well.',
    sources: [
      'Hagar wanders in the wilderness of Beersheba (Genesis 21:14).',
      'She sets the child under a bush and weeps (Genesis 21:16).',
      'God opens her eyes to a well of water (Genesis 21:19).'
    ],
    points: [
      { ancient: 'Beersheba', modern: 'Beersheba, Israel', x: 85, y: 15, lat: 31.25, lon: 34.79 },
      { ancient: 'Wilderness of Beersheba', modern: 'Negev wilderness', x: 75, y: 30, lat: 31.05, lon: 34.72 },
      { ancient: 'Wilderness of Paran', modern: 'central Sinai / Negev', x: 15, y: 85, lat: 30.3, lon: 34.3 }
    ],
    steps: [
      { label: 'Sent into the wild', ref: 'Genesis 21:14', copy: 'Abraham gives Hagar bread and a skin of water and sends her off with the boy. She wanders in the wilderness of Beersheba.', miles: 15, at: 1 },
      { label: 'A mother\'s grief', ref: 'Genesis 21:15-16', copy: 'When the water is gone, she puts the boy under a bush and sits away from him, weeping.', at: 1 },
      { label: 'God hears the boy', ref: 'Genesis 21:17-18', copy: '“Do not be afraid, for God has heard the voice of the boy where he lies.”', at: 1 },
      { label: 'A well revealed', ref: 'Genesis 21:19', copy: 'God opens her eyes, and she sees a well of water.', at: 1 },
      { label: 'Home in Paran', ref: 'Genesis 21:20-21', copy: 'God is with the boy. He becomes an archer and lives in the wilderness of Paran.', miles: 55, at: 2 }
    ]
  },
  {
    id: 'esau-settles-seir',
    title: 'Esau Settles in Seir',
    subtitle: 'Moving away from Jacob into the hills of Edom',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 36, chTo: 36 }
    ],
    distance: 90,
    mode: 'Migration with herds',
    days: 'A parting of brothers',
    modern: 'The Hebron hills south to the mountains of Edom',
    note: 'Seir is the rugged highland of Edom, south and east of the Dead Sea.',
    sources: [
      'Esau takes his household away from Jacob (Genesis 36:6).',
      'He settles in the hill country of Seir (Genesis 36:8).',
      'He becomes the father of the Edomites in Seir (Genesis 36:9).'
    ],
    points: [
      { ancient: 'Canaan (Hebron)', modern: 'Hebron, West Bank', x: 15, y: 15, lat: 31.53, lon: 35.1 },
      { ancient: 'Mount Seir (Edom)', modern: 'Edom highlands, Jordan', x: 85, y: 85, lat: 30.5, lon: 35.4 }
    ],
    steps: [
      { label: 'Leaving Jacob', ref: 'Genesis 36:6-7', copy: 'Esau takes his family and livestock to a land away from Jacob; the land cannot support them both.', at: 0 },
      { label: 'Dwelling in Seir', ref: 'Genesis 36:8', copy: 'Esau, that is Edom, settles in the hill country of Seir.', miles: 75, at: 1 },
      { label: 'Father of Edom', ref: 'Genesis 36:9', copy: 'These are the generations of Esau, father of the Edomites.', at: 1 },
      { label: 'Chiefs of Edom', ref: 'Genesis 36:40-43', copy: 'The chiefs of Edom are listed by their places in the land they possess.', at: 1 }
    ]
  },
  {
    id: 'brothers-grain-egypt',
    title: 'The Brothers Buy Grain',
    subtitle: 'Jacob’s sons go down to Egypt in the famine',
    certainty: 'Approximate route',
    refs: [
      { book: 'GEN', chFrom: 42, chTo: 42 }
    ],
    distance: 250,
    mode: 'Caravan of donkeys',
    days: 'A journey for survival',
    modern: 'The Hebron hills down to Egypt',
    note: 'Joseph recognizes his brothers, but they do not know him.',
    sources: [
      'Ten brothers go down to buy grain in Egypt (Genesis 42:3).',
      'They bow before Joseph, the governor (Genesis 42:6).',
      'Joseph recognizes them but conceals himself (Genesis 42:8).'
    ],
    points: [
      { ancient: 'Hebron', modern: 'Hebron', x: 84, y: 40.9, lat: 31.53, lon: 35.1 },
      { ancient: 'Egypt', modern: 'Lower Egypt', x: 16, y: 59.1, lat: 30.8, lon: 31.9 }
    ],
    steps: [
      { label: 'Down to Egypt', ref: 'Genesis 42:3', copy: 'Ten of Joseph’s brothers go down to buy grain.', miles: 230, at: 1 },
      { label: 'Bowing before Joseph', ref: 'Genesis 42:6', copy: 'They bow with their faces to the ground before him.', miles: 0, at: 1 },
      { label: 'Joseph knows them', ref: 'Genesis 42:8', copy: 'Joseph recognizes his brothers, but they do not recognize him.', miles: 0, at: 1 },
      { label: 'Sent home with grain', ref: 'Genesis 42:25', copy: 'He fills their sacks and secretly returns their silver.', miles: 230, at: 0 }
    ]
  },
  {
    id: 'israel-leaves-sinai',
    title: 'Leaving Mount Sinai',
    subtitle: 'The cloud lifts and Israel sets out for Paran',
    certainty: 'Approximate route',
    refs: [
      { book: 'NUM', chFrom: 10, chTo: 10 }
    ],
    distance: 120,
    mode: 'The camp on the march',
    days: 'A three-day march',
    modern: 'The Sinai interior toward the Paran wilderness',
    note: 'The camps after Sinai (Taberah, Kibroth-hattaavah, Hazeroth) are unknown sites; the first stop is placed roughly three days on.',
    sources: [
      'The cloud lifts from the tabernacle (Numbers 10:11).',
      'Israel sets out from Sinai into the wilderness of Paran (Numbers 10:12).',
      'The ark goes before them to seek a resting place (Numbers 10:33).'
    ],
    points: [
      { ancient: 'Mount Sinai', modern: 'traditionally Jebel Musa (site debated)', x: 15, y: 85, lat: 28.54, lon: 33.97 },
      { ancient: 'Three days\' journey', modern: 'toward Hazeroth (spot unknown)', x: 53, y: 75, lat: 28.8, lon: 34.15 },
      { ancient: 'Wilderness of Paran', modern: 'central Sinai / Negev', x: 85, y: 15, lat: 30.3, lon: 34.3 }
    ],
    steps: [
      { label: 'The cloud lifts', ref: 'Numbers 10:11-12', copy: 'In the second year the cloud rises from the tabernacle, and Israel sets out from the wilderness of Sinai.', at: 0 },
      { label: 'Tribe by tribe', ref: 'Numbers 10:13-28', copy: 'They march in order under their banners, Judah first.', at: 0 },
      { label: 'The ark leads', ref: 'Numbers 10:33-34', copy: 'The ark goes ahead of them three days to find a place to rest, the cloud over them by day.', miles: 20, at: 1 },
      { label: '“Rise up, O LORD!”', ref: 'Numbers 10:35-36', copy: 'Whenever the ark set out, Moses said, “Rise up, O LORD! May Your enemies be scattered.”', at: 1 },
      { label: 'Into Paran', ref: 'Numbers 12:16', copy: 'After Taberah, Kibroth-hattaavah and Hazeroth, they camp in the wilderness of Paran.', miles: 110, at: 2 }
    ]
  },
  {
    id: 'kibroth-hattaavah',
    title: 'The Graves of Craving',
    subtitle: 'From Kibroth-hattaavah to Hazeroth',
    certainty: 'Approximate route',
    refs: [
      { book: 'NUM', chFrom: 11, chTo: 11 }
    ],
    distance: 30,
    mode: 'Wilderness march',
    days: 'A halt of complaint',
    modern: 'The Paran wilderness of Sinai',
    note: 'Kibroth-hattaavah is unknown. Hazeroth is traditionally placed at Ain Hudhera.',
    sources: [
      'The rabble craves meat and weeps (Numbers 11:4).',
      'A wind brings quail from the sea (Numbers 11:31).',
      'The place is named Kibroth-hattaavah, graves of craving (Numbers 11:34).'
    ],
    points: [
      { ancient: 'Kibroth-hattaavah', modern: 'between Sinai and Hazeroth (site unknown)', x: 15, y: 85, lat: 28.8, lon: 34.15 },
      { ancient: 'Hazeroth', modern: 'traditionally Ain Hudhera (site debated)', x: 85, y: 15, lat: 28.93, lon: 34.42 }
    ],
    steps: [
      { label: 'Craving meat', ref: 'Numbers 11:4-6', copy: 'The people weep again: “Who will feed us meat?” They remember the fish of Egypt.', at: 0 },
      { label: 'Quail from the sea', ref: 'Numbers 11:31-32', copy: 'A wind from the Lord drives quail in from the sea all around the camp.', at: 0 },
      { label: 'Graves of craving', ref: 'Numbers 11:33-34', copy: 'A plague strikes, and the place is named Kibroth-hattaavah, where they bury the people who craved.', at: 0 },
      { label: 'On to Hazeroth', ref: 'Numbers 11:35', copy: 'From there the people journey to Hazeroth and stay there.', miles: 18, at: 1 }
    ]
  },
  {
    id: 'midianite-war',
    title: 'War against Midian',
    subtitle: 'Vengeance on Midian from the plains of Moab',
    certainty: 'Approximate route',
    refs: [
      { book: 'NUM', chFrom: 31, chTo: 31 }
    ],
    distance: 80,
    mode: 'Army on the march',
    days: 'A campaign of judgment',
    modern: 'The Jordan valley east into the Moab and Midian deserts',
    note: 'Numbers doesn\'t say where the battle was fought; the Midianites were then living alongside Moab (Numbers 22:4; 25:6).',
    sources: [
      'Arm men to execute the Lord’s vengeance on Midian (Numbers 31:3).',
      'They war against Midian as the Lord commanded (Numbers 31:7).',
      'They bring the captives and spoil to the camp on the plains of Moab (Numbers 31:12).'
    ],
    points: [
      { ancient: 'Plains of Moab', modern: 'Jordan valley across from Jericho', x: 15, y: 15, lat: 31.85, lon: 35.6 },
      { ancient: 'Midian\'s camps', modern: 'near Moab (spot unknown)', x: 85, y: 85, lat: 31.4, lon: 36.1 }
    ],
    steps: [
      { label: 'Called to war', ref: 'Numbers 31:1-6', copy: 'Moses says, “Arm some of your men for war,” a thousand from each tribe, with Phinehas the priest.', at: 0 },
      { label: 'Midian defeated', ref: 'Numbers 31:7-11', copy: 'They fight against Midian and kill its five kings and Balaam son of Beor.', miles: 40, at: 1 },
      { label: 'Back to the camp', ref: 'Numbers 31:12-13', copy: 'They bring the captives and plunder to Moses and Eleazar at the camp on the plains of Moab.', miles: 40, at: 0 }
    ]
  },
  {
    id: 'transjordan-settlement',
    title: 'The Tribes Settle Gilead',
    subtitle: 'Reuben and Gad claim the land east of the Jordan',
    certainty: 'Approximate route',
    refs: [
      { book: 'NUM', chFrom: 32, chTo: 32 }
    ],
    distance: 70,
    mode: 'Resettlement with herds',
    days: 'Dividing the eastern land',
    modern: 'The Gilead and Bashan highlands of Jordan',
    note: 'The cattle-rich tribes ask for the pastures east of the Jordan.',
    sources: [
      'Reuben and Gad see that Jazer and Gilead are good for cattle (Numbers 32:1).',
      'They ask for the land east of the Jordan (Numbers 32:5).',
      'Moses gives them Gilead and Bashan (Numbers 32:33).'
    ],
    points: [
      { ancient: 'Plains of Moab', modern: 'Jordan valley across from Jericho', x: 15, y: 52, lat: 31.85, lon: 35.6 },
      { ancient: 'Dibon', modern: 'Dhiban, Jordan', x: 85, y: 85, lat: 31.5, lon: 35.78 },
      { ancient: 'Gilead', modern: 'Gilead highlands, Jordan', x: 73, y: 15, lat: 32.25, lon: 35.75 }
    ],
    steps: [
      { label: 'Good land for cattle', ref: 'Numbers 32:1-4', copy: 'Reuben and Gad have huge herds and see that Jazer and Gilead are good for livestock.', at: 0 },
      { label: 'A bold request', ref: 'Numbers 32:5-15', copy: '“Let this land be given to your servants as a possession. Do not make us cross the Jordan.” Moses warns them.', at: 0 },
      { label: 'Armed and ready', ref: 'Numbers 32:16-27', copy: 'They promise to cross over armed ahead of Israel until every tribe has its land.', at: 0 },
      { label: 'Granted', ref: 'Numbers 32:28-33', copy: 'Moses gives them, with half of Manasseh, the kingdoms of Sihon and Og.', at: 0 },
      { label: 'Building cities', ref: 'Numbers 32:34-38', copy: 'The Gadites build Dibon, Ataroth and Aroer; the Reubenites rebuild Heshbon and others.', miles: 26, at: 1 },
      { label: 'Gilead taken', ref: 'Numbers 32:39-42', copy: 'The descendants of Machir son of Manasseh take Gilead and settle there.', miles: 55, at: 2 }
    ]
  },
  {
    id: 'gibeonites-gilgal',
    title: 'The Gibeonite Deception',
    subtitle: 'A ruse that brings Gibeon to the camp at Gilgal',
    certainty: 'Approximate route',
    refs: [
      { book: 'JOS', chFrom: 9, chTo: 9 }
    ],
    distance: 20,
    mode: 'A disguised embassy',
    days: 'A clever deception',
    modern: 'The Benjamin plateau to the Jordan valley',
    note: 'The Gibeonites pretend to come from a far country to make a treaty.',
    sources: [
      'The Gibeonites act with cunning (Joshua 9:3-4).',
      'They come to the camp at Gilgal with worn provisions (Joshua 9:6).',
      'Joshua makes peace and a covenant with them (Joshua 9:15).'
    ],
    points: [
      { ancient: 'Gibeon', modern: 'El-Jib, West Bank', x: 16, y: 52.5, lat: 31.85, lon: 35.18 },
      { ancient: 'Gilgal', modern: 'Jordan valley', x: 84, y: 47.5, lat: 31.87, lon: 35.5 }
    ],
    steps: [
      { label: 'A cunning plan', ref: 'Joshua 9:3-5', copy: 'The Gibeonites load worn-out sacks, old patched wineskins and dry, moldy bread.', at: 0 },
      { label: 'Coming to Gilgal', ref: 'Joshua 9:6', copy: '“We have come from a distant land; please make a treaty with us.”', miles: 18, at: 1 },
      { label: 'Peace sworn', ref: 'Joshua 9:14-15', copy: 'Without asking the Lord, Joshua makes peace with them, and the leaders swear an oath.', at: 1 },
      { label: 'Neighbors after all', ref: 'Joshua 9:16-17', copy: 'Three days later Israel learns they are neighbors and reaches their cities on the third day.', miles: 18, at: 0 },
      { label: 'Woodcutters and water carriers', ref: 'Joshua 9:18-27', copy: 'Bound by the oath, Israel spares them, and they serve the house of God.', at: 0 }
    ]
  },
  {
    id: 'caleb-hebron',
    title: 'Caleb Claims Hebron',
    subtitle: 'The faithful spy takes his mountain at last',
    certainty: 'Approximate route',
    refs: [
      { book: 'JOS', chFrom: 14, chTo: 15 }
    ],
    distance: 35,
    mode: 'Conquest on foot',
    days: 'Forty-five years after the spies',
    modern: 'The Jordan valley up to the Hebron hills',
    note: 'Caleb, who trusted God among the spies, receives Hebron as his inheritance.',
    sources: [
      'Caleb comes to Joshua at Gilgal (Joshua 14:6).',
      '"Give me this hill country" (Joshua 14:12).',
      'Joshua blesses him and gives him Hebron (Joshua 14:13).'
    ],
    points: [
      { ancient: 'Gilgal', modern: 'Jordan valley', x: 84, y: 16.1, lat: 31.87, lon: 35.5 },
      { ancient: 'Hebron', modern: 'Hebron', x: 32.7, y: 67.3, lat: 31.53, lon: 35.1 },
      { ancient: 'Debir', modern: 'Khirbet Rabud', x: 16, y: 83.9, lat: 31.42, lon: 34.97 }
    ],
    steps: [
      { label: 'Coming to Joshua', ref: 'Joshua 14:6-11', copy: 'At Gilgal, Caleb reminds Joshua of the Lord\'s promise at Kadesh-barnea, forty-five years before.', at: 0 },
      { label: '“Give me this hill country”', ref: 'Joshua 14:12', copy: 'At eighty-five he asks for the hill country where the Anakim live.', at: 0 },
      { label: 'Hebron granted', ref: 'Joshua 14:13-14', copy: 'Joshua blesses Caleb and gives him Hebron, because he followed the Lord fully.', at: 0 },
      { label: 'The Anakim driven out', ref: 'Joshua 15:13-14', copy: 'Caleb drives out the three sons of Anak from Hebron.', miles: 40, at: 1 },
      { label: 'Debir taken', ref: 'Joshua 15:15-17', copy: 'Othniel captures Debir and wins Caleb\'s daughter Achsah as his wife.', miles: 11, at: 2 }
    ]
  },
  {
    id: 'joshua-shechem-covenant',
    title: 'The Covenant at Shechem',
    subtitle: 'Joshua gathers Israel for a final charge',
    certainty: 'Approximate route',
    refs: [
      { book: 'JOS', chFrom: 24, chTo: 24 }
    ],
    distance: 20,
    mode: 'National assembly',
    days: 'A solemn gathering',
    modern: 'The hills of Samaria at Shechem',
    note: 'Shechem lies between Mounts Gerizim and Ebal, a place of covenant.',
    sources: [
      'Joshua gathers all Israel to Shechem (Joshua 24:1).',
      '"As for me and my house, we will serve the Lord" (Joshua 24:15).',
      'He makes a covenant and sets up a great stone (Joshua 24:25-26).'
    ],
    points: [
      { ancient: 'Shechem', modern: 'near Nablus, West Bank', x: 85, y: 15, lat: 32.21, lon: 35.28 },
      { ancient: 'Timnath-serah', modern: 'Khirbet Tibnah (likely)', x: 15, y: 85, lat: 32.01, lon: 35.11 }
    ],
    steps: [
      { label: 'Israel gathered', ref: 'Joshua 24:1-13', copy: 'Joshua gathers all the tribes at Shechem and retells all the Lord has done.', at: 0 },
      { label: '“Choose this day”', ref: 'Joshua 24:14-15', copy: '“As for me and my house, we will serve the LORD!”', at: 0 },
      { label: 'A covenant made', ref: 'Joshua 24:25', copy: 'Joshua makes a covenant for the people that day at Shechem.', at: 0 },
      { label: 'The witness stone', ref: 'Joshua 24:26-27', copy: 'He sets up a large stone under the oak near the sanctuary of the Lord.', at: 0 },
      { label: 'Joshua buried', ref: 'Joshua 24:29-30', copy: 'Joshua dies at 110 and is buried in his inheritance at Timnath-serah.', miles: 12, at: 1 },
      { label: 'Joseph\'s bones', ref: 'Joshua 24:32', copy: 'The bones of Joseph, brought up from Egypt, are buried at Shechem on the land Jacob bought.', miles: 12, at: 0 }
    ]
  },
  {
    id: 'samson-timnah',
    title: 'Samson at Timnah',
    subtitle: 'Down to Timnah, where he tears a lion apart',
    certainty: 'Approximate route',
    refs: [
      { book: 'JDG', chFrom: 14, chTo: 14 }
    ],
    distance: 8,
    mode: 'Walking',
    days: 'A wedding errand',
    modern: 'The Sorek valley of the Shephelah',
    note: 'Timnah lay in Philistine country; Samson finds honey in the lion’s carcass.',
    sources: [
      'Samson goes down to Timnah and sees a woman (Judges 14:1).',
      'A young lion roars at him (Judges 14:5).',
      'The Spirit rushes on him and he tears the lion apart (Judges 14:6).'
    ],
    points: [
      { ancient: 'Zorah', modern: 'Tzora, Israel', x: 84, y: 61.4, lat: 31.77, lon: 34.98 },
      { ancient: 'Timnah', modern: 'Tel Batash', x: 16, y: 38.6, lat: 31.79, lon: 34.91 }
    ],
    steps: [
      { label: 'Down to Timnah', ref: 'Judges 14:1', copy: 'Samson sees a Philistine woman and wants her for his wife.', miles: 5, at: 1 },
      { label: 'The roaring lion', ref: 'Judges 14:5', copy: 'A young lion comes roaring toward him in the vineyards.', miles: 0, at: 1 },
      { label: 'Torn apart', ref: 'Judges 14:6', copy: 'The Spirit rushes on him; he tears the lion like a young goat.', miles: 0, at: 1 },
      { label: 'Honey in the carcass', ref: 'Judges 14:8', copy: 'Returning, he finds bees and honey in the lion’s body.', miles: 3, at: 1 }
    ]
  },
  {
    id: 'abimelech-thebez',
    title: 'Abimelech at Thebez',
    subtitle: 'From ruined Shechem to his death at Thebez',
    certainty: 'Approximate route',
    refs: [
      { book: 'JDG', chFrom: 9, chTo: 9 }
    ],
    distance: 12,
    mode: 'Siege warfare',
    days: 'A tyrant’s downfall',
    modern: 'The hills of Samaria north of Shechem',
    note: 'A woman drops a millstone from the tower and crushes Abimelech’s skull.',
    sources: [
      'Abimelech is made king at Shechem (Judges 9:6).',
      'He destroys Shechem and sows it with salt (Judges 9:45).',
      'At Thebez a woman drops a millstone on his head (Judges 9:53).'
    ],
    points: [
      { ancient: 'Shechem', modern: 'Nablus, West Bank', x: 26.5, y: 84, lat: 32.21, lon: 35.28 },
      { ancient: 'Thebez', modern: 'Tubas, West Bank', x: 73.5, y: 16, lat: 32.32, lon: 35.37 }
    ],
    steps: [
      { label: 'King at Shechem', ref: 'Judges 9:6', copy: 'The men of Shechem make Abimelech king by the oak.', miles: 0, at: 0 },
      { label: 'Shechem destroyed', ref: 'Judges 9:45', copy: 'He razes the city and sows it with salt.', miles: 0, at: 0 },
      { label: 'The tower of Thebez', ref: 'Judges 9:50', copy: 'He goes to Thebez and besieges its strong tower.', miles: 10, at: 1 },
      { label: 'The millstone', ref: 'Judges 9:53', copy: 'A woman drops a millstone and crushes his skull.', miles: 0, at: 1 }
    ]
  },
  {
    id: 'levite-gibeah',
    title: 'The Levite at Gibeah',
    subtitle: 'A grim journey from Bethlehem through Gibeah',
    certainty: 'Approximate route',
    refs: [
      { book: 'JDG', chFrom: 19, chTo: 19 }
    ],
    distance: 20,
    mode: 'Walking with a donkey',
    days: 'A journey into outrage',
    modern: 'Bethlehem north past Jerusalem to Gibeah',
    note: 'A dark account that rouses all Israel against Benjamin.',
    sources: [
      'A Levite goes to Bethlehem for his concubine (Judges 19:1).',
      'They pass by Jebus as the day declines (Judges 19:11).',
      'They turn aside to lodge at Gibeah (Judges 19:15).'
    ],
    points: [
      { ancient: 'Hill country of Ephraim', modern: 'a remote part (spot unknown)', x: 15, y: 15, lat: 32.1, lon: 35.2 },
      { ancient: 'Bethlehem', modern: 'Bethlehem, West Bank', x: 15, y: 85, lat: 31.7, lon: 35.2 },
      { ancient: 'Jebus', modern: 'Jerusalem', x: 85, y: 71, lat: 31.78, lon: 35.23 },
      { ancient: 'Gibeah', modern: 'Tell el-Ful', x: 85, y: 64, lat: 31.82, lon: 35.23 }
    ],
    steps: [
      { label: 'Going to Bethlehem', ref: 'Judges 19:1-3', copy: 'In the days with no king, a Levite from Ephraim goes to Bethlehem to bring back his concubine.', miles: 30, at: 1 },
      { label: 'Lingering', ref: 'Judges 19:4-10', copy: 'Her father keeps them for days; late on the fifth day they finally set out.', at: 1 },
      { label: 'Passing Jebus', ref: 'Judges 19:10-12', copy: 'They will not stop in Jebus, a city of foreigners.', miles: 6, at: 2 },
      { label: 'Lodging at Gibeah', ref: 'Judges 19:14-21', copy: 'At sunset they reach Gibeah of Benjamin, and an old man takes them in.', miles: 3, at: 3 },
      { label: 'Israel roused', ref: 'Judges 19:22-30', copy: 'After a night of violence there, the Levite sends word through all Israel: “Nothing like this has been seen or done.”', miles: 25, at: 0 }
    ]
  },
  {
    id: 'samuel-mizpah-ebenezer',
    title: 'Victory at Mizpah',
    subtitle: 'Samuel gathers Israel and raises the Ebenezer stone',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 7, chTo: 7 }
    ],
    distance: 12,
    mode: 'National gathering',
    days: 'A day of repentance and rescue',
    modern: 'The Benjamin hills northwest of Jerusalem',
    note: 'The ark had been at Kiriath-jearim twenty years (1 Samuel 7:2). Shen and Beth-car are unknown sites.',
    sources: [
      'Samuel gathers Israel to Mizpah to pray (1 Samuel 7:5).',
      'The Lord thunders against the Philistines (1 Samuel 7:10).',
      'Samuel sets up the stone Ebenezer (1 Samuel 7:12).'
    ],
    points: [
      { ancient: 'Kiriath-jearim', modern: 'Judean hills', x: 16, y: 60, lat: 31.81, lon: 35.1 },
      { ancient: 'Mizpah', modern: 'Tell en-Nasbeh', x: 84, y: 40, lat: 31.83, lon: 35.18 }
    ],
    steps: [
      { label: 'Gathered to pray', ref: '1 Samuel 7:3-6', copy: '“Gather all Israel to Mizpah, and I will pray to the LORD on your behalf.” They fast and confess their sin.', miles: 8, at: 1 },
      { label: 'Crying to the Lord', ref: '1 Samuel 7:7-9', copy: 'As the Philistines come up, Samuel offers a lamb and cries out, and the Lord answers him.', at: 1 },
      { label: 'Thunder from heaven', ref: '1 Samuel 7:10-11', copy: 'The Lord thunders against the Philistines, and Israel chases them from Mizpah to below Beth-car.', at: 1 },
      { label: 'The Ebenezer stone', ref: '1 Samuel 7:12', copy: 'Samuel sets up a stone between Mizpah and Shen: “Thus far the LORD has helped us.”', at: 1 }
    ]
  },
  {
    id: 'saul-amalek',
    title: 'Saul Spares Agag',
    subtitle: 'A campaign against Amalek that costs Saul the throne',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 15, chTo: 15 }
    ],
    distance: 60,
    mode: 'Army on the march',
    days: 'A test of obedience',
    modern: 'The northern Negev toward the desert of Shur',
    note: 'Telaim and the city of Amalek are unknown sites and are placed approximately.',
    sources: [
      'Saul musters the people at Telaim (1 Samuel 15:4).',
      'He spares Agag and the best of the spoil (1 Samuel 15:9).',
      '"To obey is better than sacrifice" (1 Samuel 15:22).'
    ],
    points: [
      { ancient: 'Telaim', modern: 'northern Negev (site unknown)', x: 47, y: 61, lat: 31.1, lon: 34.9 },
      { ancient: 'City of Amalek', modern: 'Negev toward Shur (site unknown)', x: 15, y: 85, lat: 30.7, lon: 34.4 },
      { ancient: 'Carmel', modern: 'Khirbet el-Kirmil, south of Hebron', x: 61, y: 41, lat: 31.43, lon: 35.13 },
      { ancient: 'Gilgal', modern: 'Jordan valley near Jericho (site debated)', x: 85, y: 15, lat: 31.87, lon: 35.5 }
    ],
    steps: [
      { label: 'Mustered at Telaim', ref: '1 Samuel 15:1-4', copy: 'Samuel gives Saul the Lord\'s command against Amalek, and Saul counts his army at Telaim.', at: 0 },
      { label: 'Lying in wait', ref: '1 Samuel 15:5-7', copy: 'He comes to the city of Amalek, waits in the valley, and strikes the Amalekites.', miles: 40, at: 1 },
      { label: 'Sparing the best', ref: '1 Samuel 15:8-9', copy: 'Saul spares King Agag and the best of the sheep and cattle.', at: 1 },
      { label: 'A monument at Carmel', ref: '1 Samuel 15:10-12', copy: 'The Lord regrets making Saul king. Saul sets up a monument for himself at Carmel.', miles: 65, at: 2 },
      { label: 'Obedience over sacrifice', ref: '1 Samuel 15:12-23', copy: 'At Gilgal, Samuel confronts him: “Behold, obedience is better than sacrifice.”', miles: 45, at: 3 }
    ]
  },
  {
    id: 'abigail-carmel',
    title: 'Abigail Meets David',
    subtitle: 'A wise woman keeps David from bloodshed',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 25, chTo: 25 }
    ],
    distance: 10,
    mode: 'Riding a donkey',
    days: 'A day of swift mercy',
    modern: 'The Judean hills around Maon and Carmel',
    note: '1 Samuel 25:1 says David went down to the Wilderness of Paran (the Greek Old Testament reads Maon). His men had been guarding Nabal\'s shepherds near Carmel (25:15-16).',
    sources: [
      'Nabal of Maon shears sheep at Carmel (1 Samuel 25:2).',
      'David sets out with four hundred men (1 Samuel 25:13).',
      'Abigail hurries to meet him with provisions (1 Samuel 25:18).'
    ],
    points: [
      { ancient: 'David\'s camp', modern: 'wilderness near Maon', x: 15, y: 85, lat: 31.4, lon: 35.13 },
      { ancient: 'Carmel of Judah', modern: 'Khirbet el-Kirmil', x: 15, y: 15, lat: 31.43, lon: 35.13 }
    ],
    steps: [
      { label: 'Nabal\'s insult', ref: '1 Samuel 25:2-11', copy: 'David sends ten young men to Nabal, who is shearing his sheep at Carmel. Nabal insults them.', at: 0 },
      { label: 'David\'s anger', ref: '1 Samuel 25:12-13', copy: '“Strap on your swords!” About four hundred men follow David; two hundred stay with the supplies.', at: 0 },
      { label: 'Abigail\'s gift', ref: '1 Samuel 25:18-31', copy: 'Abigail loads donkeys with bread, wine and food and meets David in a mountain ravine.', at: 0 },
      { label: 'Bloodshed averted', ref: '1 Samuel 25:32-35', copy: 'David blesses her good sense for keeping him from avenging himself.', at: 0 },
      { label: 'Nabal dies', ref: '1 Samuel 25:36-38', copy: 'When Nabal hears what happened, his heart fails, and ten days later the Lord strikes him.', miles: 2, at: 1 },
      { label: 'Abigail marries David', ref: '1 Samuel 25:39-42', copy: 'David sends for her, and she goes with his messengers and becomes his wife.', miles: 2, at: 0 }
    ]
  },
  {
    id: 'saul-gilboa-death',
    title: 'The Death of Saul',
    subtitle: 'The last battle on Mount Gilboa',
    certainty: 'Approximate route',
    refs: [
      { book: '1SA', chFrom: 31, chTo: 31 }
    ],
    distance: 35,
    mode: 'Battle and rescue',
    days: 'Israel’s dark day',
    modern: 'Mount Gilboa to Beth-shan and across to Jabesh',
    note: 'The men of Jabesh-gilead recover the bodies from the wall of Beth-shan.',
    sources: [
      'Israel falls before the Philistines on Mount Gilboa (1 Samuel 31:1).',
      'Saul falls on his own sword (1 Samuel 31:4).',
      'The men of Jabesh-gilead rescue the bones (1 Samuel 31:11-13).'
    ],
    points: [
      { ancient: 'Mount Gilboa', modern: 'Mount Gilboa, Israel', x: 16, y: 55.3, lat: 32.46, lon: 35.42 },
      { ancient: 'Beth-shan', modern: 'Beit She’an', x: 39.7, y: 41.2, lat: 32.5, lon: 35.5 },
      { ancient: 'Jabesh-gilead', modern: 'Gilead, Jordan', x: 84, y: 58.8, lat: 32.45, lon: 35.65 }
    ],
    steps: [
      { label: 'Defeat at Gilboa', ref: '1 Samuel 31:1-2', copy: 'Israel flees and falls on Mount Gilboa, and Saul\'s sons, Jonathan among them, are killed.', at: 0 },
      { label: 'Saul\'s end', ref: '1 Samuel 31:3-6', copy: 'Badly wounded by archers, Saul takes his own sword and falls on it.', at: 0 },
      { label: 'Hung at Beth-shan', ref: '1 Samuel 31:8-10', copy: 'The Philistines fasten his body to the wall of Beth-shan.', miles: 6, at: 1 },
      { label: 'A brave rescue', ref: '1 Samuel 31:11-12', copy: 'The valiant men of Jabesh-gilead journey all night and take down the bodies.', at: 1 },
      { label: 'Buried at Jabesh', ref: '1 Samuel 31:12-13', copy: 'They bury the bones under the tamarisk tree in Jabesh and fast seven days.', miles: 10, at: 2 }
    ]
  },
  {
    id: 'ishbosheth-mahanaim',
    title: 'Ish-bosheth at Mahanaim',
    subtitle: 'Abner crowns Saul’s son east of the Jordan',
    certainty: 'Approximate route',
    refs: [
      { book: '2SA', chFrom: 2, chTo: 2 }
    ],
    distance: 40,
    mode: 'Royal flight and crowning',
    days: 'A divided kingdom',
    modern: 'The Jezreel area across to Gilead',
    note: 'The text doesn\'t say where Abner brought Ish-bosheth from.',
    sources: [
      'Abner takes Ish-bosheth to Mahanaim (2 Samuel 2:8).',
      'He makes him king over Israel (2 Samuel 2:9).',
      'Abner goes out from Mahanaim to Gibeon (2 Samuel 2:12).'
    ],
    points: [
      { ancient: 'Mahanaim', modern: 'Gilead, Jordan (site debated)', x: 85, y: 15, lat: 32.19, lon: 35.66 },
      { ancient: 'Pool of Gibeon', modern: 'El-Jib, West Bank', x: 15, y: 85, lat: 31.85, lon: 35.18 }
    ],
    steps: [
      { label: 'Taken to Mahanaim', ref: '2 Samuel 2:8', copy: 'Abner brings Saul\'s son Ish-bosheth over to Mahanaim.', at: 0 },
      { label: 'Crowned over Israel', ref: '2 Samuel 2:9-10', copy: 'Abner makes him king over Gilead, Ephraim, Benjamin and all Israel; Judah follows David.', at: 0 },
      { label: 'Out to Gibeon', ref: '2 Samuel 2:12-17', copy: 'Abner marches out to Gibeon. Joab\'s men meet them across the pool, and a fierce battle follows.', miles: 45, at: 1 },
      { label: 'Asahel falls', ref: '2 Samuel 2:18-23', copy: 'Swift Asahel chases Abner and will not turn aside, and Abner kills him.', at: 1 },
      { label: 'Back through the night', ref: '2 Samuel 2:29', copy: 'All night Abner\'s men march through the Arabah, cross the Jordan and reach Mahanaim.', miles: 45, at: 0 }
    ]
  },
  {
    id: 'david-rephaim',
    title: 'Battles in the Valley of Rephaim',
    subtitle: 'David twice routs the Philistines below Jerusalem',
    certainty: 'Approximate route',
    refs: [
      { book: '2SA', chFrom: 5, chTo: 5 }
    ],
    distance: 18,
    mode: 'Defensive war',
    days: 'Two swift victories',
    modern: 'The valley southwest of Jerusalem',
    note: 'David inquires of the Lord and wins at Baal-perazim and the balsam trees.',
    sources: [
      'The Philistines spread out in the Valley of Rephaim (2 Samuel 5:18).',
      'David defeats them at Baal-perazim (2 Samuel 5:20).',
      'He strikes them from Geba to Gezer (2 Samuel 5:25).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 85, y: 58, lat: 31.78, lon: 35.23 },
      { ancient: 'Valley of Rephaim', modern: 'southwest of Jerusalem', x: 74, y: 80, lat: 31.74, lon: 35.18 },
      { ancient: 'Baal-perazim', modern: 'near Jerusalem (site debated)', x: 69, y: 85, lat: 31.73, lon: 35.16 },
      { ancient: 'Gezer', modern: 'Tel Gezer', x: 15, y: 15, lat: 31.86, lon: 34.92 }
    ],
    steps: [
      { label: 'The Philistines spread out', ref: '2 Samuel 5:17-19', copy: 'Hearing David is king, the Philistines spread out in the Valley of Rephaim. David asks the Lord.', miles: 4, at: 1 },
      { label: 'Burst of waters', ref: '2 Samuel 5:20-21', copy: 'At Baal-perazim: “Like a bursting flood, the LORD has burst out against my enemies before me.”', miles: 2, at: 2 },
      { label: 'Circle behind them', ref: '2 Samuel 5:22-24', copy: 'When they come again, the Lord says to circle behind them and wait for the sound of marching in the balsam trees.', miles: 2, at: 1 },
      { label: 'Gibeon to Gezer', ref: '2 Samuel 5:25', copy: 'David does as the Lord commands and strikes the Philistines from Gibeon to Gezer.', miles: 18, at: 3 }
    ]
  },
  {
    id: 'david-saul-bones',
    title: 'Burying Saul’s Bones',
    subtitle: 'David brings Saul and Jonathan home to Zela',
    certainty: 'Approximate route',
    refs: [
      { book: '2SA', chFrom: 21, chTo: 21 }
    ],
    distance: 60,
    mode: 'A solemn recovery',
    days: 'An act of honor',
    modern: 'Gilead across to the hills of Benjamin',
    note: 'David gathers the bones from Jabesh and buries them in the family tomb.',
    sources: [
      'David takes the bones of Saul and Jonathan from Jabesh-gilead (2 Samuel 21:12).',
      'He brings up the bones (2 Samuel 21:13).',
      'They bury them in the tomb of Kish at Zela (2 Samuel 21:14).'
    ],
    points: [
      { ancient: 'Jabesh-gilead', modern: 'Gilead, Jordan', x: 85, y: 15, lat: 32.45, lon: 35.65 },
      { ancient: 'Zela', modern: 'land of Benjamin (site uncertain)', x: 15, y: 85, lat: 31.83, lon: 35.2 }
    ],
    steps: [
      { label: 'Bones from Jabesh', ref: '2 Samuel 21:12', copy: 'David takes the bones of Saul and Jonathan from the men of Jabesh-gilead, who had taken them from Beth-shan.', at: 0 },
      { label: 'Brought up', ref: '2 Samuel 21:13', copy: 'He brings them up, and the bones of the seven who were hanged are gathered too.', miles: 55, at: 1 },
      { label: 'Buried at Zela', ref: '2 Samuel 21:14', copy: 'They bury Saul and Jonathan in the tomb of Saul\'s father Kish.', at: 1 },
      { label: 'God answers', ref: '2 Samuel 21:14', copy: 'After that, God answers their prayers for the land.', at: 1 }
    ]
  },
  {
    id: 'solomon-ophir-fleet',
    title: 'Solomon’s Fleet to Ophir',
    subtitle: 'Sailing the Red Sea for gold from Ophir',
    certainty: 'Approximate route',
    refs: [
      { book: '1KI', chFrom: 9, chTo: 10 }
    ],
    distance: 500,
    mode: 'Sailing the Red Sea',
    days: 'A long sea voyage',
    modern: 'The Gulf of Aqaba south down the Red Sea',
    note: 'Ophir\'s location is unknown; suggestions include southern Arabia, East Africa and India. The trail only points down the Red Sea.',
    sources: [
      'Solomon builds a fleet at Ezion-geber on the Red Sea (1 Kings 9:26).',
      'Hiram sends experienced seamen (1 Kings 9:27).',
      'They go to Ophir and bring back gold (1 Kings 9:28).'
    ],
    points: [
      { ancient: 'Ezion-geber', modern: 'near Eilat / Aqaba (site debated)', x: 15, y: 15, lat: 29.55, lon: 34.95 },
      { ancient: 'Toward Ophir', modern: 'down the Red Sea (Ophir unknown)', x: 85, y: 85, lat: 26.5, lon: 36 }
    ],
    steps: [
      { label: 'A fleet at Ezion-geber', ref: '1 Kings 9:26', copy: 'Solomon builds a fleet at Ezion-geber, near Eloth in Edom, on the shore of the Red Sea.', at: 0 },
      { label: 'Hiram\'s sailors', ref: '1 Kings 9:27', copy: 'Hiram sends sailors who know the sea to serve with Solomon\'s men.', at: 0 },
      { label: 'Gold from Ophir', ref: '1 Kings 9:28', copy: 'They sail to Ophir and bring back 420 talents of gold.', at: 1, by: 'sea' },
      { label: 'Every three years', ref: '1 Kings 10:22', copy: 'Once every three years the ships of Tarshish arrive with gold, silver, ivory, apes and peacocks.', at: 0, by: 'sea' }
    ]
  },
  {
    id: 'jeroboam-bethel-dan',
    title: 'The Calves of Bethel and Dan',
    subtitle: 'Jeroboam sets up rival altars at the kingdom’s ends',
    certainty: 'Approximate route',
    refs: [
      { book: '1KI', chFrom: 12, chTo: 12 }
    ],
    distance: 120,
    mode: 'Royal decree',
    days: 'A new false worship',
    modern: 'From Bethel north to the foot of Hermon',
    note: 'Two golden calves are placed at Bethel and Dan to keep Israel from Jerusalem.',
    sources: [
      'Jeroboam makes two calves of gold (1 Kings 12:28).',
      'He sets one in Bethel and one in Dan (1 Kings 12:29).',
      'This becomes a great sin (1 Kings 12:30).'
    ],
    points: [
      { ancient: 'Shechem', modern: 'Nablus, West Bank', x: 43.3, y: 69.6, lat: 32.21, lon: 35.28 },
      { ancient: 'Bethel', modern: 'Beitin, West Bank', x: 40.7, y: 84, lat: 31.93, lon: 35.22 },
      { ancient: 'Dan', modern: 'Tel Dan, Israel', x: 59.3, y: 16, lat: 33.25, lon: 35.65 }
    ],
    steps: [
      { label: 'Two golden calves', ref: '1 Kings 12:25-28', copy: '“Here, O Israel, are your gods, who brought you up out of the land of Egypt.”', at: 0 },
      { label: 'One at Bethel', ref: '1 Kings 12:29', copy: 'He sets up one calf at Bethel.', miles: 20, at: 1 },
      { label: 'One at Dan', ref: '1 Kings 12:29-30', copy: 'The other goes to Dan, and the people go as far as Dan to worship it. This becomes a sin.', miles: 110, at: 2 },
      { label: 'A feast of his own', ref: '1 Kings 12:32-33', copy: 'Jeroboam makes up a feast and offers sacrifices on the altar he built at Bethel.', miles: 110, at: 1 }
    ]
  },
  {
    id: 'man-of-god-bethel',
    title: 'The Man of God at Bethel',
    subtitle: 'A prophet from Judah cries against Jeroboam’s altar',
    certainty: 'Approximate route',
    refs: [
      { book: '1KI', chFrom: 13, chTo: 13 }
    ],
    distance: 30,
    mode: 'Walking',
    days: 'A prophetic errand',
    modern: 'The Judean hills up to Bethel',
    note: 'The man of God\'s town in Judah isn\'t named.',
    sources: [
      'A man of God comes from Judah to Bethel (1 Kings 13:1).',
      'He cries against the altar (1 Kings 13:2).',
      'Jeroboam’s hand withers as he points (1 Kings 13:4).'
    ],
    points: [
      { ancient: 'Judah', modern: 'Judean hills (town not named)', x: 15, y: 85, lat: 31.7, lon: 35.1 },
      { ancient: 'Bethel', modern: 'Beitin, West Bank', x: 85, y: 15, lat: 31.93, lon: 35.22 },
      { ancient: 'On the road', modern: 'near Bethel (spot unknown)', x: 73, y: 27, lat: 31.89, lon: 35.2 }
    ],
    steps: [
      { label: 'Sent to Bethel', ref: '1 Kings 13:1', copy: 'As Jeroboam stands by the altar, a man of God comes from Judah to Bethel by the word of the Lord.', miles: 25, at: 1 },
      { label: 'Crying against the altar', ref: '1 Kings 13:2-3', copy: '“O altar, O altar … A son named Josiah will be born to the house of David.”', at: 1 },
      { label: 'The withered hand', ref: '1 Kings 13:4-6', copy: 'Jeroboam\'s outstretched hand shrivels, the altar splits, and at the prophet\'s prayer the hand is restored.', at: 1 },
      { label: 'A lying invitation', ref: '1 Kings 13:11-22', copy: 'An old prophet of Bethel deceives him into eating and drinking there, against the Lord\'s command.', at: 1 },
      { label: 'The lion on the road', ref: '1 Kings 13:23-25', copy: 'As he goes on his way, a lion meets him and kills him; the donkey and the lion stand beside the body.', miles: 3, at: 2 }
    ]
  },
  {
    id: 'elisha-moab-campaign',
    title: 'The Campaign against Moab',
    subtitle: 'Three kings march through the wilderness of Edom',
    certainty: 'Approximate route',
    refs: [
      { book: '2KI', chFrom: 3, chTo: 3 }
    ],
    distance: 120,
    mode: 'Army on the march',
    days: 'A waterless march',
    modern: 'Samaria south around the Dead Sea into Moab',
    note: 'Elisha promises water in the dry streambed; the siege reaches Kir-hareseth.',
    sources: [
      'They march by the wilderness of Edom (2 Kings 3:8).',
      'Elisha says the streambed will be full of pools (2 Kings 3:16).',
      'They besiege Kir-hareseth (2 Kings 3:25).'
    ],
    points: [
      { ancient: 'Samaria', modern: 'Sebastia, West Bank', x: 39, y: 16, lat: 32.28, lon: 35.19 },
      { ancient: 'Wilderness of Edom', modern: 'South of the Dead Sea', x: 43.3, y: 84, lat: 30.8, lon: 35.3 },
      { ancient: 'Kir-hareseth', modern: 'Kerak, Jordan', x: 59, y: 67, lat: 31.18, lon: 35.7 }
    ],
    steps: [
      { label: 'By way of Edom', ref: '2 Kings 3:6-9', copy: 'The kings of Israel, Judah and Edom take the long road through the Desert of Edom; after seven days they have no water.', miles: 150, at: 1 },
      { label: 'Ditches in the valley', ref: '2 Kings 3:11-19', copy: 'Elisha: “This is what the LORD says: ‘Dig this valley full of ditches.’”', at: 1 },
      { label: 'Water from Edom', ref: '2 Kings 3:20-23', copy: 'In the morning water flows from the direction of Edom, and the Moabites see it red as blood.', at: 1 },
      { label: 'Siege of Kir-hareseth', ref: '2 Kings 3:24-26', copy: 'Israel routs Moab, destroys its cities and surrounds Kir-hareseth.', miles: 32, at: 2 },
      { label: 'Withdrawal', ref: '2 Kings 3:27', copy: 'The king of Moab offers his firstborn son on the city wall. Great fury comes against Israel, and they go home.', miles: 120, at: 0 }
    ]
  },
  {
    id: 'hazael-damascus',
    title: 'Elisha and Hazael',
    subtitle: 'The prophet travels to Damascus to foresee a king',
    certainty: 'Approximate route',
    refs: [
      { book: '2KI', chFrom: 8, chTo: 8 }
    ],
    distance: 140,
    mode: 'Walking',
    days: 'A prophetic errand north',
    modern: 'Israel up to Damascus in Syria',
    note: 'Elisha weeps, knowing the harm Hazael will bring to Israel.',
    sources: [
      'Elisha comes to Damascus while Ben-hadad is ill (2 Kings 8:7).',
      'Hazael meets him with a gift (2 Kings 8:9).',
      'Elisha foresees Hazael becoming king (2 Kings 8:13).'
    ],
    points: [
      { ancient: 'Israel', modern: 'Samaria region (Elisha\'s start not named)', x: 15, y: 85, lat: 32.28, lon: 35.19 },
      { ancient: 'Damascus', modern: 'Damascus, Syria', x: 85, y: 15, lat: 33.51, lon: 36.29 }
    ],
    steps: [
      { label: 'Coming to Damascus', ref: '2 Kings 8:7', copy: 'Elisha comes to Damascus while Ben-hadad king of Aram is sick.', miles: 130, at: 1 },
      { label: 'Hazael\'s gift', ref: '2 Kings 8:8-9', copy: 'Hazael brings forty camel loads of gifts to ask whether the king will recover.', at: 1 },
      { label: 'The prophet weeps', ref: '2 Kings 8:10-12', copy: 'Elisha stares at him until Hazael is ashamed, then weeps over the harm he will do Israel.', at: 1 },
      { label: 'A king foretold', ref: '2 Kings 8:13', copy: '“The LORD has shown me that you will be king over Aram.”', at: 1 },
      { label: 'Hazael takes the throne', ref: '2 Kings 8:14-15', copy: 'The next day Hazael smothers the king and reigns in his place.', at: 1 }
    ]
  },
  {
    id: 'ahaz-damascus',
    title: 'Ahaz Goes to Damascus',
    subtitle: 'A faithless king bows to Assyria’s power',
    certainty: 'Approximate route',
    refs: [
      { book: '2KI', chFrom: 16, chTo: 16 }
    ],
    distance: 140,
    mode: 'Royal journey',
    days: 'A journey of compromise',
    modern: 'Jerusalem up to Damascus',
    note: 'Ahaz copies a pagan altar he sees at Damascus for the temple.',
    sources: [
      'Ahaz appeals to Tiglath-pileser of Assyria (2 Kings 16:7).',
      'The Assyrians capture Damascus (2 Kings 16:9).',
      'Ahaz goes to Damascus and copies an altar there (2 Kings 16:10).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 32.5, y: 84, lat: 31.78, lon: 35.23 },
      { ancient: 'Damascus', modern: 'Damascus, Syria', x: 67.5, y: 16, lat: 33.51, lon: 36.29 }
    ],
    steps: [
      { label: 'Appeal to Assyria', ref: '2 Kings 16:5-8', copy: '“I am your servant and your son. Come up and save me.” Ahaz sends the temple silver and gold.', at: 0 },
      { label: 'Damascus falls', ref: '2 Kings 16:9', copy: 'The king of Assyria captures Damascus and carries its people into exile.', miles: 130, at: 1 },
      { label: 'A king\'s visit', ref: '2 Kings 16:10', copy: 'Ahaz goes to meet Tiglath-pileser at Damascus and sees the altar there.', at: 1 },
      { label: 'A copied altar', ref: '2 Kings 16:10-16', copy: 'He sends its design home, and Uriah the priest builds a copy for the temple in Jerusalem.', miles: 130, at: 0 }
    ]
  },
  {
    id: 'israel-deported-assyria',
    title: 'Israel Exiled to Assyria',
    subtitle: 'The northern kingdom carried away from Samaria',
    certainty: 'Approximate route',
    refs: [
      { book: '2KI', chFrom: 17, chTo: 17 }
    ],
    distance: 500,
    mode: 'Captives on the road',
    days: 'The end of the northern kingdom',
    modern: 'Samaria up the Fertile Crescent to northern Syria',
    note: 'Gozan on the Habor River is shown; Halah and the cities of the Medes lay farther east.',
    sources: [
      'The king of Assyria besieges Samaria three years (2 Kings 17:5).',
      'He carries Israel away to Assyria (2 Kings 17:6).',
      'So Israel is exiled from their own land (2 Kings 17:23).'
    ],
    points: [
      { ancient: 'Samaria', modern: 'Sebastia, West Bank', x: 20.2, y: 84, lat: 32.28, lon: 35.19 },
      { ancient: 'Gozan (Habor)', modern: 'NE Syria', x: 79.8, y: 16, lat: 36.8, lon: 40 }
    ],
    steps: [
      { label: 'Three-year siege', ref: '2 Kings 17:5', copy: 'The king of Assyria invades the land and besieges Samaria for three years.', at: 0 },
      { label: 'Carried to Assyria', ref: '2 Kings 17:6', copy: 'Samaria falls, and Israel is settled in Halah, in Gozan by the Habor River, and in the cities of the Medes.', miles: 500, at: 1 },
      { label: 'Why it happened', ref: '2 Kings 17:7-23', copy: 'Israel had sinned against the Lord and would not listen to the prophets, so they were exiled from their land.', at: 1 }
    ]
  },
  {
    id: 'amos-tekoa-bethel',
    title: 'Amos at Bethel',
    subtitle: 'A shepherd of Tekoa confronts the royal sanctuary',
    certainty: 'Approximate route',
    refs: [
      { book: 'AMO', chFrom: 7, chTo: 7 }
    ],
    distance: 35,
    mode: 'Walking',
    days: 'A prophet sent north',
    modern: 'The Judean wilderness up to Bethel',
    note: 'Amos was one of the shepherds of Tekoa (Amos 1:1).',
    sources: [
      'Amaziah the priest of Bethel accuses Amos (Amos 7:10).',
      '"O seer, flee to the land of Judah" (Amos 7:12).',
      '"I was a herdsman and a dresser of sycamore figs" (Amos 7:14).'
    ],
    points: [
      { ancient: 'Tekoa', modern: 'Tuqu, West Bank', x: 49, y: 84, lat: 31.65, lon: 35.21 },
      { ancient: 'Bethel', modern: 'Beitin, West Bank', x: 51, y: 16, lat: 31.93, lon: 35.22 }
    ],
    steps: [
      { label: 'Accused at Bethel', ref: 'Amos 7:10-11', copy: 'Amaziah, priest of Bethel, sends word to King Jeroboam that Amos is conspiring against him.', miles: 22, at: 1 },
      { label: '“Flee to the land of Judah”', ref: 'Amos 7:12-13', copy: '“Go away, you seer! Flee to the land of Judah; earn your bread there and do your prophesying there.”', at: 1 },
      { label: 'No prophet by trade', ref: 'Amos 7:14', copy: '“I was a herdsman and a tender of sycamore-fig trees.”', at: 1 },
      { label: 'Sent by the Lord', ref: 'Amos 7:15', copy: '“The LORD took me from following the flock and said to me, ‘Go, prophesy to My people Israel.’”', at: 1 }
    ]
  },
  {
    id: 'jeremiah-euphrates-belt',
    title: 'Jeremiah’s Ruined Belt',
    subtitle: 'A long symbolic journey to the Euphrates and back',
    certainty: 'Approximate route',
    refs: [
      { book: 'JER', chFrom: 13, chTo: 13 }
    ],
    distance: 700,
    mode: 'A prophetic sign-act',
    days: 'Many days each way',
    modern: 'Jerusalem northeast toward the Euphrates',
    note: 'The Hebrew is Perath, normally the Euphrates, about 400 miles away. Some suggest a spring called Ein Prat (Wadi Farah), a few miles from Jeremiah\'s home town of Anathoth.',
    sources: [
      'Go to the Euphrates and hide the loincloth in a rock cleft (Jeremiah 13:4).',
      'Jeremiah hides it as commanded (Jeremiah 13:5).',
      'After many days he finds it ruined, good for nothing (Jeremiah 13:7).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 15, y: 85, lat: 31.78, lon: 35.23 },
      { ancient: 'Perath', modern: 'the Euphrates (some suggest Ein Prat near Anathoth)', x: 85, y: 15, lat: 35.95, lon: 38.3 }
    ],
    steps: [
      { label: 'Hide it at Perath', ref: 'Jeremiah 13:1-4', copy: '“Take the loincloth … go at once to Perath and hide it there in a crevice of the rocks.”', at: 0 },
      { label: 'Hidden as told', ref: 'Jeremiah 13:5', copy: 'Jeremiah goes and hides it at Perath.', miles: 400, at: 1 },
      { label: 'Go back for it', ref: 'Jeremiah 13:6', copy: 'Many days later: “Arise, go to Perath, and get the loincloth.”', miles: 400, at: 0 },
      { label: 'Ruined', ref: 'Jeremiah 13:7-9', copy: 'He digs it up, ruined and of no use. So the Lord will ruin the pride of Judah and Jerusalem.', miles: 400, at: 1 }
    ]
  },
  {
    id: 'nehemiah-susa-jerusalem',
    title: 'Nehemiah Returns',
    subtitle: 'From the citadel of Susa to rebuild Jerusalem’s wall',
    certainty: 'Approximate route',
    refs: [
      { book: 'NEH', chFrom: 2, chTo: 2 }
    ],
    distance: 900,
    mode: 'Caravan with a royal escort',
    days: 'A long journey with the king’s letters',
    modern: 'Southwest Iran up the Fertile Crescent to Jerusalem',
    note: 'The road isn\'t recorded; by the usual route up the Tigris and around the desert it was roughly 1,000 miles.',
    sources: [
      'Nehemiah is cupbearer in Susa the citadel (Nehemiah 2:1).',
      'He asks to rebuild the city of his fathers’ tombs (Nehemiah 2:5).',
      'He comes to Jerusalem and inspects the walls by night (Nehemiah 2:11-13).'
    ],
    points: [
      { ancient: 'Susa (Shushan)', modern: 'Shush, Iran', x: 85, y: 15, lat: 32.19, lon: 48.26 },
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 15, y: 85, lat: 31.78, lon: 35.23 }
    ],
    steps: [
      { label: 'The sad cupbearer', ref: 'Nehemiah 2:1-4', copy: 'Nehemiah serves wine to King Artaxerxes with a sad face. He prays, then answers.', at: 0 },
      { label: 'A bold request', ref: 'Nehemiah 2:5-8', copy: '“Send me to Judah, to the city where my fathers are buried, so that I may rebuild it.” The king grants it.', at: 0 },
      { label: 'Arrival in Jerusalem', ref: 'Nehemiah 2:9-11', copy: 'With army officers and horsemen, he delivers the king\'s letters beyond the Euphrates and reaches Jerusalem.', miles: 1000, at: 1 },
      { label: 'Inspecting by night', ref: 'Nehemiah 2:12-18', copy: 'He rides out at night to inspect the broken walls, then tells the people: “Come, let us rebuild the wall of Jerusalem.”', at: 1 }
    ]
  },
  {
    id: 'david-census-circuit',
    title: 'Joab’s Census Circuit',
    subtitle: 'Numbering Israel from Aroer to Dan to Beersheba',
    certainty: 'Approximate route',
    refs: [
      { book: '2SA', chFrom: 24, chTo: 24 }
    ],
    distance: 400,
    mode: 'A nine-month circuit',
    days: 'Nine months and twenty days',
    modern: 'A grand loop around the whole land',
    note: 'Joab reluctantly numbers the people, a census that brings a plague.',
    sources: [
      'Joab is sent to number Israel from Dan to Beersheba (2 Samuel 24:2).',
      'They cross the Jordan and begin at Aroer (2 Samuel 24:5).',
      'They come to Tyre and the cities, then return (2 Samuel 24:7-8).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 45, y: 69, lat: 31.78, lon: 35.23 },
      { ancient: 'Aroer', modern: 'by the Arnon gorge, Jordan', x: 84, y: 78, lat: 31.47, lon: 35.81 },
      { ancient: 'Gad and Jazer', modern: 'Gilead, Jordan', x: 76, y: 62, lat: 32, lon: 35.7 },
      { ancient: 'Dan', modern: 'Tel Dan, Israel', x: 73, y: 24, lat: 33.25, lon: 35.65 },
      { ancient: 'Sidon', modern: 'Saida, Lebanon', x: 54, y: 15, lat: 33.56, lon: 35.37 },
      { ancient: 'Tyre', modern: 'Tyre, Lebanon', x: 43, y: 24, lat: 33.27, lon: 35.2 },
      { ancient: 'Beersheba', modern: 'Beersheba, Israel', x: 15, y: 85, lat: 31.25, lon: 34.79 }
    ],
    steps: [
      { label: 'Number the people', ref: '2 Samuel 24:1-4', copy: '“Go now throughout the tribes of Israel from Dan to Beersheba and register the troops.” Joab objects but goes.', at: 0 },
      { label: 'Starting at Aroer', ref: '2 Samuel 24:5', copy: 'They cross the Jordan and camp near Aroer, in the middle of the valley.', miles: 55, at: 1 },
      { label: 'Gad, Jazer and Gilead', ref: '2 Samuel 24:5-6', copy: 'They go on toward Gad and Jazer, then to Gilead.', miles: 35, at: 2 },
      { label: 'On to Dan', ref: '2 Samuel 24:6', copy: 'Through Gilead and the land of Tahtim-hodshi, on to Dan-jaan.', miles: 90, at: 3 },
      { label: 'Around to Sidon', ref: '2 Samuel 24:6', copy: 'They reach Sidon on the coast.', miles: 35, at: 4 },
      { label: 'The fortress of Tyre', ref: '2 Samuel 24:7', copy: 'They go toward the fortress of Tyre and all the cities of the Hivites and Canaanites.', miles: 22, at: 5 },
      { label: 'Down to Beersheba', ref: '2 Samuel 24:7', copy: 'Finally they go to the Negev of Judah, to Beersheba.', miles: 150, at: 6 },
      { label: 'Back to Jerusalem', ref: '2 Samuel 24:8-9', copy: 'After nine months and twenty days they return to Jerusalem with the count.', miles: 50, at: 0 }
    ]
  },
  {
    id: 'jehoshaphat-beracah',
    title: 'The Battle Is the Lord’s',
    subtitle: 'Jehoshaphat marches to the wilderness of Tekoa',
    certainty: 'Approximate route',
    refs: [
      { book: '2CH', chFrom: 20, chTo: 20 }
    ],
    distance: 30,
    mode: 'Army that sings instead of fights',
    days: 'A day of deliverance',
    modern: 'Jerusalem down toward En-gedi and the Dead Sea',
    note: 'The Ascent of Ziz and the Wilderness of Jeruel are unknown; they lay between En-gedi and Tekoa.',
    sources: [
      'A great multitude comes from beyond the sea, from En-gedi (2 Chronicles 20:2).',
      'They will come up by the ascent of Ziz (2 Chronicles 20:16).',
      'They assemble in the Valley of Beracah to bless the Lord (2 Chronicles 20:26).'
    ],
    points: [
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 52, y: 15, lat: 31.78, lon: 35.23 },
      { ancient: 'Wilderness of Tekoa', modern: 'Judean wilderness', x: 85, y: 85, lat: 31.6, lon: 35.3 },
      { ancient: 'Valley of Beracah', modern: 'wadi near Tekoa', x: 15, y: 77, lat: 31.62, lon: 35.15 }
    ],
    steps: [
      { label: 'A vast army', ref: '2 Chronicles 20:1-4', copy: 'Word comes that a vast army from beyond the Sea is already at En-gedi. Jehoshaphat proclaims a fast.', at: 0 },
      { label: 'Not your battle', ref: '2 Chronicles 20:14-17', copy: '“The battle does not belong to you, but to God.” Tomorrow they will see the enemy coming up the Ascent of Ziz.', at: 0 },
      { label: 'Singers go first', ref: '2 Chronicles 20:20-21', copy: 'Early in the morning they leave for the Wilderness of Tekoa, with singers praising the Lord ahead of the army.', miles: 12, at: 1 },
      { label: 'The enemy turns on itself', ref: '2 Chronicles 20:22-24', copy: 'As they sing, the Lord sets ambushes, and the invaders destroy one another.', at: 1 },
      { label: 'The Valley of Blessing', ref: '2 Chronicles 20:26', copy: 'On the fourth day they gather to bless the Lord, and the place is named the Valley of Beracah.', miles: 5, at: 2 },
      { label: 'Home with joy', ref: '2 Chronicles 20:27-28', copy: 'With Jehoshaphat at their head, they return joyfully to Jerusalem.', miles: 12, at: 0 }
    ]
  },
  {
    id: 'return-from-egypt-nazareth',
    title: 'The Return from Egypt',
    subtitle: 'Joseph brings the child from Egypt to Nazareth',
    certainty: 'Approximate route',
    refs: [
      { book: 'MAT', chFrom: 2, chTo: 2 }
    ],
    distance: 350,
    mode: 'Walking with a family',
    days: 'The journey home',
    modern: 'Egypt back across Sinai to Galilee',
    note: 'Matthew says Joseph came into the land of Israel but, afraid of Archelaus in Judea, turned aside to Galilee. Where he crossed into the land is not recorded.',
    sources: [
      'An angel appears to Joseph in Egypt (Matthew 2:19).',
      'He takes the child to the land of Israel (Matthew 2:21).',
      'Afraid of Archelaus, he withdraws to Galilee (Matthew 2:22).'
    ],
    points: [
      { ancient: 'Egypt', modern: 'Nile Delta, Egypt', x: 15, y: 85, lat: 30.8, lon: 31.5 },
      { ancient: 'Into the land of Israel', modern: 'southern coastal road (spot unknown)', x: 69, y: 61, lat: 31.45, lon: 34.45 },
      { ancient: 'Nazareth', modern: 'Nazareth, Israel', x: 85, y: 15, lat: 32.7, lon: 35.3 }
    ],
    steps: [
      { label: 'The angel’s word', ref: 'Matthew 2:19-20', copy: 'After Herod dies, an angel tells Joseph in a dream to take the child and his mother back to Israel.', at: 0 },
      { label: 'To the land of Israel', ref: 'Matthew 2:21', copy: 'Joseph gets up and takes the child and his mother into the land of Israel.', miles: 200, at: 1 },
      { label: 'Turning to Galilee', ref: 'Matthew 2:22', copy: 'Afraid of Archelaus, who reigns in Judea, and warned in a dream, he withdraws to Galilee.', miles: 105, at: 2 },
      { label: 'A home in Nazareth', ref: 'Matthew 2:23', copy: 'He settles in a town called Nazareth, fulfilling what the prophets said.', at: 2 }
    ]
  },
  {
    id: 'shepherds-bethlehem',
    title: 'The Shepherds at Bethlehem',
    subtitle: 'From the night fields to the manger',
    certainty: 'Well attested',
    refs: [
      { book: 'LUK', chFrom: 2, chTo: 2 }
    ],
    distance: 2,
    mode: 'Walking by night',
    days: 'The night of the nativity',
    modern: 'The fields just outside Bethlehem',
    note: 'Shepherds keeping watch are the first to hear of the Savior’s birth.',
    sources: [
      'Shepherds keep watch over their flocks by night (Luke 2:8).',
      '"Unto you is born a Savior" (Luke 2:11).',
      'They find the baby lying in a manger (Luke 2:16).'
    ],
    points: [
      { ancient: 'Shepherds’ fields', modern: 'Beit Sahour area', x: 84, y: 50, lat: 31.7, lon: 35.23 },
      { ancient: 'Bethlehem', modern: 'Bethlehem', x: 16, y: 50, lat: 31.7, lon: 35.2 }
    ],
    steps: [
      { label: 'Watching the flocks', ref: 'Luke 2:8', copy: 'Shepherds are in the fields keeping watch by night.', miles: 0, at: 0 },
      { label: 'Good news of great joy', ref: 'Luke 2:11', copy: '"Unto you is born this day a Savior, Christ the Lord."', miles: 0, at: 0 },
      { label: '"Let us go and see"', ref: 'Luke 2:15', copy: 'They hurry to Bethlehem to see what has happened.', miles: 2, at: 1 },
      { label: 'Finding the manger', ref: 'Luke 2:16', copy: 'They find Mary, Joseph, and the baby in the manger.', miles: 0, at: 1 }
    ]
  },
  {
    id: 'john-baptist-machaerus',
    title: 'John the Baptist Beheaded',
    subtitle: 'Imprisonment and death at the fortress of Machaerus',
    certainty: 'Traditional site',
    refs: [
      { book: 'MRK', chFrom: 6, chTo: 6 }
    ],
    distance: 60,
    mode: 'News carried to Galilee',
    days: 'A grim banquet',
    modern: 'The fortress east of the Dead Sea to Galilee',
    note: 'The Gospels don\'t name John\'s prison; the historian Josephus says it was the fortress of Machaerus, east of the Dead Sea.',
    sources: [
      'Herod gives a banquet on his birthday (Mark 6:21).',
      'The girl asks for John’s head on a platter (Mark 6:25).',
      'His disciples take the body and lay it in a tomb (Mark 6:29).'
    ],
    points: [
      { ancient: 'Machaerus', modern: 'Mukawir, Jordan', x: 52.8, y: 84, lat: 31.57, lon: 35.62 },
      { ancient: 'Galilee', modern: 'Sea of Galilee region', x: 47.2, y: 16, lat: 32.8, lon: 35.5 }
    ],
    steps: [
      { label: 'Herod’s banquet', ref: 'Mark 6:21-22', copy: 'On his birthday Herod gives a banquet for his nobles and officers.', at: 0 },
      { label: 'A deadly request', ref: 'Mark 6:23-26', copy: 'Prompted by her mother, the girl asks for the head of John the Baptist on a platter.', at: 0 },
      { label: 'John beheaded', ref: 'Mark 6:27-28', copy: 'An executioner is sent and beheads John in the prison.', at: 0 },
      { label: 'Told to Jesus', ref: 'Mark 6:29; Matthew 14:12', copy: 'John\'s disciples bury his body and go and tell Jesus.', miles: 55, at: 1 }
    ]
  },
  {
    id: 'barnabas-mark-cyprus',
    title: 'Barnabas and Mark Sail to Cyprus',
    subtitle: 'After a sharp parting, the gospel still goes out',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 15, chTo: 15 }
    ],
    distance: 130,
    mode: 'Sailing',
    days: 'A new mission begins',
    modern: 'Antioch by sea to Cyprus',
    note: 'Paul and Barnabas part over John Mark; Barnabas takes Mark to Cyprus.',
    sources: [
      'Barnabas wants to take John Mark (Acts 15:37).',
      'They part ways; Barnabas takes Mark and sails to Cyprus (Acts 15:39).',
      'Paul chooses Silas and goes through Syria (Acts 15:40).'
    ],
    points: [
      { ancient: 'Antioch', modern: 'Antakya, Turkey', x: 85, y: 15, lat: 36.2, lon: 36.16 },
      { ancient: 'Cyprus', modern: 'Cyprus (Salamis port)', x: 15, y: 85, lat: 35.18, lon: 33.9 }
    ],
    steps: [
      { label: 'Mark to come along', ref: 'Acts 15:36-38', copy: 'Barnabas wants to take John Mark; Paul does not, since Mark had deserted them in Pamphylia.', at: 0 },
      { label: 'Paul takes Silas', ref: 'Acts 15:40', copy: 'After a sharp disagreement they part ways. Paul chooses Silas and is commended to the grace of the Lord.', at: 0 },
      { label: 'Barnabas sails to Cyprus', ref: 'Acts 15:39', copy: 'Barnabas takes Mark and sails to Cyprus.', miles: 130, at: 1, by: 'sea' }
    ]
  },
  {
    id: 'agabus-famine-relief',
    title: 'Famine Relief to Judea',
    subtitle: 'Carrying aid from Antioch up to Jerusalem',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 11, chTo: 11 }
    ],
    distance: 300,
    mode: 'Overland with a gift',
    days: 'A journey of mercy',
    modern: 'Antioch down the Levant to Jerusalem',
    note: 'Agabus foretells a famine; the Antioch church sends help.',
    sources: [
      'Agabus foretells a great famine (Acts 11:28).',
      'The disciples determine to send relief to Judea (Acts 11:29).',
      'Barnabas and Saul carry it to the elders (Acts 11:30).'
    ],
    points: [
      { ancient: 'Antioch', modern: 'Antakya, Turkey', x: 55.9, y: 16, lat: 36.2, lon: 36.16 },
      { ancient: 'Jerusalem', modern: 'Jerusalem', x: 44.1, y: 84, lat: 31.78, lon: 35.23 }
    ],
    steps: [
      { label: 'A famine foretold', ref: 'Acts 11:28', copy: 'Agabus predicts a great famine over all the world.', miles: 0, at: 0 },
      { label: 'Sending relief', ref: 'Acts 11:29', copy: 'Each disciple gives according to his ability.', miles: 0, at: 0 },
      { label: 'Carried to the elders', ref: 'Acts 11:30', copy: 'Barnabas and Saul bring the gift to Jerusalem.', miles: 300, at: 1 }
    ]
  },
  {
    id: 'paul-syria-cilicia',
    title: 'Through Syria and Cilicia',
    subtitle: 'The second journey begins overland to Tarsus and Derbe',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 15, chTo: 16 }
    ],
    distance: 230,
    mode: 'Walking',
    days: 'Strengthening the churches',
    modern: 'Antioch through Tarsus into the highlands',
    note: 'Paul revisits the churches with Silas, strengthening them.',
    sources: [
      'Paul departs with Silas, commended by the brothers (Acts 15:40).',
      'He goes through Syria and Cilicia strengthening the churches (Acts 15:41).',
      'He comes to Derbe and Lystra (Acts 16:1).'
    ],
    points: [
      { ancient: 'Antioch', modern: 'Antakya, Turkey', x: 84, y: 66.9, lat: 36.2, lon: 36.16 },
      { ancient: 'Tarsus', modern: 'Tarsus, Turkey', x: 54.4, y: 45.7, lat: 36.92, lon: 34.9 },
      { ancient: 'Derbe', modern: 'Kerti Hüyük', x: 16, y: 33.1, lat: 37.35, lon: 33.27 }
    ],
    steps: [
      { label: 'Setting out with Silas', ref: 'Acts 15:40', copy: 'Paul and Silas leave, commended to the grace of the Lord.', miles: 0, at: 0 },
      { label: 'Strengthening churches', ref: 'Acts 15:41', copy: 'They travel through Syria and Cilicia building up the churches.', miles: 130, at: 1 },
      { label: 'On to Derbe', ref: 'Acts 16:1', copy: 'He comes to Derbe and then to Lystra.', miles: 100, at: 2 }
    ]
  },
  {
    id: 'paul-derbe-lystra-timothy',
    title: 'Timothy Joins Paul',
    subtitle: 'At Lystra a young disciple is added to the team',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 16, chTo: 16 }
    ],
    distance: 60,
    mode: 'Walking',
    days: 'Building the team',
    modern: 'The plains of south-central Turkey',
    note: 'Timothy, well spoken of, joins Paul and Silas.',
    sources: [
      'At Lystra Paul finds Timothy, a disciple (Acts 16:1).',
      'Timothy is well spoken of by the brothers (Acts 16:2).',
      'Paul takes him along (Acts 16:3).'
    ],
    points: [
      { ancient: 'Derbe', modern: 'Kerti Hüyük', x: 84, y: 77.2, lat: 37.35, lon: 33.27 },
      { ancient: 'Lystra', modern: 'Hatunsaray area', x: 16, y: 53.1, lat: 37.58, lon: 32.45 },
      { ancient: 'Iconium', modern: 'Konya, Turkey', x: 19.3, y: 22.8, lat: 37.87, lon: 32.49 }
    ],
    steps: [
      { label: 'A disciple at Lystra', ref: 'Acts 16:1', copy: 'At Lystra Paul finds Timothy, son of a believing Jewish woman and a Greek father.', miles: 55, at: 1 },
      { label: 'Well spoken of', ref: 'Acts 16:2', copy: 'The brothers in Lystra and Iconium speak well of him.', at: 1 },
      { label: 'Joining the mission', ref: 'Acts 16:3', copy: 'Paul wants Timothy to come along on the journey.', at: 1 },
      { label: 'Churches strengthened', ref: 'Acts 16:4-5', copy: 'Town by town they deliver the council\'s decisions, and the churches grow stronger and larger every day.', miles: 20, at: 2 }
    ]
  },
  {
    id: 'paul-phrygia-troas',
    title: 'Led to Troas',
    subtitle: 'The Spirit redirects Paul to the edge of the Aegean',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 16, chTo: 16 }
    ],
    distance: 400,
    mode: 'Walking',
    days: 'A Spirit-guided detour',
    modern: 'Central Turkey across to the northwest coast',
    note: 'Forbidden to preach in Asia or Bithynia, they come down to Troas.',
    sources: [
      'The Spirit forbids them to speak in Asia (Acts 16:6).',
      'The Spirit of Jesus does not allow them into Bithynia (Acts 16:7).',
      'They pass by Mysia and go down to Troas (Acts 16:8).'
    ],
    points: [
      { ancient: 'Phrygia & Galatia', modern: 'Central Turkey', x: 84, y: 61.3, lat: 38.5, lon: 31 },
      { ancient: 'Mysia', modern: 'NW Turkey', x: 41.9, y: 43.2, lat: 39.5, lon: 28 },
      { ancient: 'Troas', modern: 'Dalyan, Turkey', x: 16, y: 38.7, lat: 39.75, lon: 26.16 }
    ],
    steps: [
      { label: 'Forbidden in Asia', ref: 'Acts 16:6', copy: 'They are kept by the Spirit from speaking in Asia.', miles: 250, at: 0 },
      { label: 'Bithynia closed', ref: 'Acts 16:7', copy: 'When they try Bithynia, the Spirit of Jesus does not allow it.', miles: 100, at: 1 },
      { label: 'Down to Troas', ref: 'Acts 16:8', copy: 'Passing by Mysia, they come down to the port of Troas.', miles: 50, at: 2 }
    ]
  },
  {
    id: 'paul-corinth-stay',
    title: 'Paul Stays in Corinth',
    subtitle: 'From Athens to a year and a half in Corinth',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 18, chTo: 18 }
    ],
    distance: 50,
    mode: 'Walking',
    days: 'A long, fruitful stay',
    modern: 'Athens west to Corinth',
    note: 'Paul works with Aquila and Priscilla and is encouraged in a vision.',
    sources: [
      'Paul leaves Athens and goes to Corinth (Acts 18:1).',
      'He stays with Aquila and Priscilla, tentmakers (Acts 18:3).',
      '"Do not be afraid; keep on speaking" (Acts 18:9).'
    ],
    points: [
      { ancient: 'Athens', modern: 'Athens, Greece', x: 84, y: 47.8, lat: 37.98, lon: 23.73 },
      { ancient: 'Corinth', modern: 'Corinth, Greece', x: 16, y: 52.2, lat: 37.94, lon: 22.93 }
    ],
    steps: [
      { label: 'On to Corinth', ref: 'Acts 18:1', copy: 'After Athens, Paul goes to Corinth.', miles: 50, at: 1 },
      { label: 'Tentmakers together', ref: 'Acts 18:3', copy: 'He stays and works with Aquila and Priscilla.', miles: 0, at: 1 },
      { label: '"Do not be afraid"', ref: 'Acts 18:9', copy: 'The Lord speaks in a vision: "Keep on speaking."', miles: 0, at: 1 },
      { label: 'A year and a half', ref: 'Acts 18:11', copy: 'He stays teaching the word of God among them.', miles: 0, at: 1 }
    ]
  },
  {
    id: 'paul-cos-rhodes-patara',
    title: 'Sailing to Patara',
    subtitle: 'Island-hopping from Miletus toward Phoenicia',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 21, chTo: 21 }
    ],
    distance: 170,
    mode: 'Sailing the Aegean',
    days: 'A few days at sea',
    modern: 'The southwest coast of Turkey and its islands',
    note: 'At Patara they find a ship crossing straight to Phoenicia.',
    sources: [
      'They sail to Cos, then Rhodes, then Patara (Acts 21:1).',
      'They find a ship crossing to Phoenicia (Acts 21:2).',
      'They sight Cyprus and sail to Syria (Acts 21:3).'
    ],
    points: [
      { ancient: 'Miletus', modern: 'Balat, Turkey', x: 15, y: 15, lat: 37.53, lon: 27.28 },
      { ancient: 'Cos', modern: 'Kos, Greece', x: 15, y: 30, lat: 36.89, lon: 27.29 },
      { ancient: 'Rhodes', modern: 'Rhodes, Greece', x: 27, y: 40, lat: 36.43, lon: 28.22 },
      { ancient: 'Patara', modern: 'Gelemiş, Turkey', x: 40, y: 44, lat: 36.27, lon: 29.31 },
      { ancient: 'South of Cyprus', modern: 'eastern Mediterranean', x: 85, y: 85, lat: 34.45, lon: 32.9 }
    ],
    steps: [
      { label: 'Cos', ref: 'Acts 21:1', copy: 'Tearing themselves away from the Ephesian elders, they sail straight to Cos.', miles: 45, at: 1, by: 'sea' },
      { label: 'Rhodes', ref: 'Acts 21:1', copy: 'The next day they reach Rhodes.', miles: 60, at: 2, by: 'sea' },
      { label: 'A ship for Phoenicia', ref: 'Acts 21:1-2', copy: 'At Patara they find a ship crossing to Phoenicia and go aboard.', miles: 60, at: 3, by: 'sea' },
      { label: 'Past Cyprus', ref: 'Acts 21:3', copy: 'They sight Cyprus, pass it on their left, and sail on to Syria.', miles: 230, at: 4, by: 'sea' }
    ]
  },
  {
    id: 'paul-caesarea-to-crete',
    title: 'The Voyage Toward Rome',
    subtitle: 'From Caesarea past Sidon and Myra to Fair Havens',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 27, chTo: 27 }
    ],
    distance: 600,
    mode: 'Sailing under guard',
    days: 'A slow, difficult voyage',
    modern: 'Caesarea up to Sidon, then west to Crete',
    note: 'Paul sails as a prisoner; the season for sailing is growing dangerous.',
    sources: [
      'They set sail, with Aristarchus along (Acts 27:2).',
      'At Sidon Paul is allowed to visit friends (Acts 27:3).',
      'They reach Fair Havens near Lasea on Crete (Acts 27:8).'
    ],
    points: [
      { ancient: 'Caesarea', modern: 'Caesarea, Israel', x: 82, y: 85, lat: 32.5, lon: 34.89 },
      { ancient: 'Sidon', modern: 'Sidon, Lebanon', x: 85, y: 67, lat: 33.56, lon: 35.37 },
      { ancient: 'Myra', modern: 'Demre, Turkey', x: 49, y: 22, lat: 36.25, lon: 29.98 },
      { ancient: 'Cnidus', modern: 'Datça, Turkey', x: 32, y: 15, lat: 36.69, lon: 27.37 },
      { ancient: 'Fair Havens', modern: 'south coast of Crete', x: 15, y: 45, lat: 34.9, lon: 24.8 }
    ],
    steps: [
      { label: 'Setting sail', ref: 'Acts 27:1-2', copy: 'Paul and other prisoners are handed to the centurion Julius and board a ship from Adramyttium.', at: 0 },
      { label: 'Kindness at Sidon', ref: 'Acts 27:3', copy: 'Julius kindly lets Paul visit his friends to be cared for.', miles: 70, at: 1, by: 'sea' },
      { label: 'Changing ships at Myra', ref: 'Acts 27:4-6', copy: 'Sheltered by Cyprus, they reach Myra and board an Alexandrian ship bound for Italy.', miles: 450, at: 2, by: 'sea' },
      { label: 'Cnidus', ref: 'Acts 27:7', copy: 'They sail slowly for many days and barely reach Cnidus.', miles: 140, at: 3, by: 'sea' },
      { label: 'Reaching Fair Havens', ref: 'Acts 27:7-8', copy: 'Sailing under the shelter of Crete, with difficulty they come to Fair Havens.', miles: 200, at: 4, by: 'sea' }
    ]
  },
  {
    id: 'paul-shipwreck-malta',
    title: 'Shipwreck at Malta',
    subtitle: 'The northeaster, the storm, and the wreck',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 27, chTo: 27 }
    ],
    distance: 600,
    mode: 'Driven before the storm',
    days: 'Fourteen days adrift',
    modern: 'Off Crete driven west to Malta',
    note: 'A violent storm drives the ship until it runs aground at Malta.',
    sources: [
      'A tempestuous northeaster strikes (Acts 27:14).',
      'They run under the lee of Cauda (Acts 27:16).',
      'The ship runs aground and breaks up, but all reach land (Acts 27:41,44).'
    ],
    points: [
      { ancient: 'Fair Havens', modern: 'Crete (south)', x: 84, y: 53.8, lat: 34.9, lon: 24.8 },
      { ancient: 'Cauda', modern: 'Gavdos, Greece', x: 79.4, y: 54.2, lat: 34.85, lon: 24.1 },
      { ancient: 'Malta', modern: 'Malta', x: 16, y: 45.8, lat: 35.9, lon: 14.4 }
    ],
    steps: [
      { label: 'The northeaster', ref: 'Acts 27:14', copy: 'A violent wind called the northeaster rushes down.', miles: 0, at: 0 },
      { label: 'Under Cauda’s lee', ref: 'Acts 27:16', copy: 'They barely manage to secure the ship’s boat.', miles: 40, at: 1, by: 'sea' },
      { label: 'Run aground', ref: 'Acts 27:41', copy: 'The ship strikes a reef and the stern is broken by the surf.', miles: 540, at: 2, by: 'sea' },
      { label: 'All safe to land', ref: 'Acts 27:44', copy: 'On planks and debris, everyone reaches the shore alive.', miles: 0, at: 2 }
    ]
  },
  {
    id: 'jesus-ephraim-withdraws',
    title: 'Jesus Withdraws to Ephraim',
    subtitle: 'After raising Lazarus, he retreats near the wilderness',
    certainty: 'Approximate route',
    refs: [
      { book: 'JHN', chFrom: 11, chTo: 11 }
    ],
    distance: 15,
    mode: 'Walking',
    days: 'Before the final Passover',
    modern: 'Bethany north to the edge of the wilderness',
    note: 'Ephraim (Et-Taiyibeh) sits on the edge of the Judean wilderness.',
    sources: [
      'The council plots to put him to death (John 11:53).',
      'He withdraws to a town called Ephraim near the wilderness (John 11:54).',
      'Orders are given to arrest him (John 11:57).'
    ],
    points: [
      { ancient: 'Bethany', modern: 'Al-Eizariya', x: 43.6, y: 84, lat: 31.77, lon: 35.26 },
      { ancient: 'Ephraim', modern: 'Et-Taiyibeh', x: 56.4, y: 16, lat: 31.95, lon: 35.3 }
    ],
    steps: [
      { label: 'The plot to kill', ref: 'John 11:53', copy: 'From that day they make plans to put him to death.', miles: 0, at: 0 },
      { label: 'Retreat to Ephraim', ref: 'John 11:54', copy: 'He withdraws to a town called Ephraim near the wilderness.', miles: 14, at: 1 },
      { label: 'Passover near', ref: 'John 11:55', copy: 'The Passover is at hand, and many go up to purify themselves.', miles: 0, at: 1 },
      { label: 'Orders to arrest', ref: 'John 11:57', copy: 'The leaders order that anyone knowing where he is report it.', miles: 0, at: 1 }
    ]
  },
  {
    id: 'jesus-fig-tree-bethany',
    title: 'The Fig Tree and the Temple',
    subtitle: 'Between Bethany and Jerusalem in the final week',
    certainty: 'Well attested',
    refs: [
      { book: 'MRK', chFrom: 11, chTo: 11 }
    ],
    distance: 4,
    mode: 'Walking',
    days: 'Days before the cross',
    modern: 'Bethany over the Mount of Olives into Jerusalem',
    note: 'The withered fig tree frames the cleansing of the temple.',
    sources: [
      'Leaving Bethany, Jesus is hungry (Mark 11:12).',
      'He curses the barren fig tree (Mark 11:14).',
      'In Jerusalem he drives out the temple traders (Mark 11:15).'
    ],
    points: [
      { ancient: 'Bethany', modern: 'Al-Eizariya', x: 84, y: 66, lat: 31.77, lon: 35.26 },
      { ancient: 'Jerusalem (temple)', modern: 'Temple Mount', x: 16, y: 34, lat: 31.78, lon: 35.235 }
    ],
    steps: [
      { label: 'Hungry on the way', ref: 'Mark 11:12', copy: 'Leaving Bethany, Jesus is hungry and sees a fig tree.', miles: 1, at: 0 },
      { label: 'The barren tree', ref: 'Mark 11:14', copy: '"May no one ever eat fruit from you again."', miles: 0, at: 0 },
      { label: 'Cleansing the temple', ref: 'Mark 11:15', copy: 'He overturns the tables of the money-changers.', miles: 2, at: 1 },
      { label: 'The tree withered', ref: 'Mark 11:20', copy: 'In the morning the fig tree is withered to its roots.', miles: 1, at: 0 }
    ]
  },
  {
    id: 'jesus-galilee-preaching-tour',
    title: 'Preaching through Galilee',
    subtitle: 'A tour of the towns from Capernaum outward',
    certainty: 'Approximate route',
    refs: [
      { book: 'MRK', chFrom: 1, chTo: 1 }
    ],
    distance: 60,
    mode: 'Walking village to village',
    days: 'An early ministry circuit',
    modern: 'The towns around the Sea of Galilee',
    note: 'Jesus moves on to preach in the nearby towns, not staying in one place.',
    sources: [
      '"Let us go on to the next towns, that I may preach there" (Mark 1:38).',
      'He goes throughout all Galilee preaching (Mark 1:39).',
      'His fame spreads so he stays in desolate places (Mark 1:45).'
    ],
    points: [
      { ancient: 'Capernaum', modern: 'Capernaum, Sea of Galilee', x: 84, y: 31.5, lat: 32.88, lon: 35.575 },
      { ancient: 'Galilean towns', modern: 'Lower Galilee', x: 16, y: 68.5, lat: 32.8, lon: 35.4 }
    ],
    steps: [
      { label: 'On to the next towns', ref: 'Mark 1:38', copy: '"That is why I came," he says, going out to preach.', miles: 20, at: 0 },
      { label: 'Throughout Galilee', ref: 'Mark 1:39', copy: 'He preaches in their synagogues and casts out demons.', miles: 30, at: 1 },
      { label: 'Fame spreads', ref: 'Mark 1:45', copy: 'The news spreads so widely he stays in lonely places.', miles: 10, at: 1 }
    ]
  },
  {
    id: 'paul-iconium',
    title: 'Paul at Iconium',
    subtitle: 'From Pisidian Antioch, shaking off the dust',
    certainty: 'Well attested',
    refs: [
      { book: 'ACT', chFrom: 13, chTo: 14 }
    ],
    distance: 90,
    mode: 'Walking',
    days: 'Driven from city to city',
    modern: 'The highlands of south-central Turkey',
    note: 'Opposition drives them on to Lystra and Derbe.',
    sources: [
      'They shake the dust off and go to Iconium (Acts 13:51).',
      'They speak so that many believe (Acts 14:1).',
      'Learning of a plot, they flee to Lystra and Derbe (Acts 14:6).'
    ],
    points: [
      { ancient: 'Pisidian Antioch', modern: 'Yalvaç, Turkey', x: 15, y: 15, lat: 38.31, lon: 31.19 },
      { ancient: 'Iconium', modern: 'Konya, Turkey', x: 85, y: 57, lat: 37.87, lon: 32.49 },
      { ancient: 'Lystra', modern: 'Hatunsaray, Turkey', x: 83, y: 85, lat: 37.58, lon: 32.45 }
    ],
    steps: [
      { label: 'Shaking off the dust', ref: 'Acts 13:50-51', copy: 'Driven out of Pisidian Antioch, they shake the dust off their feet and go on to Iconium.', miles: 85, at: 1 },
      { label: 'Many believe', ref: 'Acts 14:1-3', copy: 'In the synagogue a great number of Jews and Greeks believe, and the Lord confirms the message with signs.', at: 1 },
      { label: 'Fleeing a plot', ref: 'Acts 14:4-6', copy: 'Learning of a plan to stone them, they flee to Lystra.', miles: 20, at: 2 }
    ]
  }
];
