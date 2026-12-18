import { pool, db, placesTable } from "@workspace/db";

const places = [
  {
    id: "fort-kochi-heritage-lanes",
    name: "Fort Kochi heritage lanes",
    area: "Fort Kochi",
    headline: "Old streets, open stories.",
    categories: ["History", "Culture"],
    budget: "Free",
    description:
      "Portuguese balconies, spice-scented lanes and a waterfront that keeps its own time. Fort Kochi rewards the unhurried wander: take the long way between Princess Street and the sea.",
    hours: "Open streets, all day",
    bestTime: "Early morning, 6:30 to 9:00",
    entryFee: "Free to wander",
    gettingThere: "On foot, easy pace",
    thingsToDo: [
      { title: "Take the lanes", text: "Look up. Every doorway on Burgher Street has another chapter." },
      { title: "St. Francis Church", text: "One of the oldest European churches in India, quiet before 10." },
      { title: "Stop for chai", text: "Find a corner tea stall and watch the cycle traffic go by." },
    ],
    latitude: 9.9658,
    longitude: 76.2421,
    image: "fort-kochi-street.jpg",
    imagePosition: null,
  },
  {
    id: "chinese-fishing-nets",
    name: "Chinese fishing nets at dawn",
    area: "Fort Kochi beach",
    headline: "Watch the city wake at the water's edge.",
    categories: ["Nature", "Local", "History"],
    budget: "Free",
    description:
      "The cantilevered nets rise and dip with a crew of four or five working the counterweights. Arrive at first light and you'll often be invited to help haul, then buy the catch from a stall a few metres away.",
    hours: "Crews work roughly 6:00 to 11:00 and late afternoon",
    bestTime: "Sunrise, low tide",
    entryFee: "Free, small tip if you lend a hand",
    gettingThere: "Walk from the Fort Kochi ferry jetty",
    thingsToDo: [
      { title: "Lend a hand", text: "Ask the crew first. They often welcome a few extra arms." },
      { title: "Buy and cook", text: "Pick fish at the stalls and have a nearby shack fry it for you." },
      { title: "Watch the ferries", text: "The Vypeen ferry crosses every few minutes, a cheap harbour ride." },
    ],
    latitude: 9.9677,
    longitude: 76.2424,
    image: "kochi-fishing-nets.jpg",
    imagePosition: null,
  },
  {
    id: "mattancherry-leaf-lunch",
    name: "Lunch at a leaf table",
    area: "Mattancherry",
    headline: "Rice, curry and a banana leaf. That's the plan.",
    categories: ["Food", "Local"],
    budget: "₹",
    description:
      "A family-run lunch counter where meals arrive on a banana leaf with sambar, thoran, pickle and fish curry if you ask. It's loud, quick and very good. Lunch only.",
    hours: "12:00 to 15:00, closed Sundays",
    bestTime: "12:15, before the office rush",
    entryFee: "Meals from about ₹120",
    gettingThere: "Auto from Fort Kochi, about 10 minutes",
    thingsToDo: [
      { title: "Eat with your hand", text: "Right hand only. Fold the leaf toward you when you're done." },
      { title: "Jew Town after", text: "Walk five minutes to the antique lanes and the old synagogue." },
      { title: "Spice warehouses", text: "Peek into the godowns where ginger is still sorted by hand." },
    ],
    latitude: 9.9575,
    longitude: 76.2597,
    image: "kerala-meal.jpg",
    imagePosition: null,
  },
  {
    id: "kashi-art-cafe",
    name: "Kashi Art Café",
    area: "Fort Kochi",
    headline: "Slow coffee in a gallery courtyard.",
    categories: ["Culture", "Food"],
    budget: "₹₹",
    description:
      "A long-running café and gallery space in a restored house. Rotating local exhibitions, a shaded courtyard and a breakfast menu that suits a late start.",
    hours: "8:30 to 19:30 daily",
    bestTime: "Late breakfast, weekdays",
    entryFee: "Gallery free, mains from about ₹350",
    gettingThere: "Burgher Street, walkable from the beach",
    thingsToDo: [
      { title: "See the show", text: "The front gallery changes every few weeks, often Kerala artists." },
      { title: "Courtyard breakfast", text: "Banana pancakes and filter coffee under the trees." },
      { title: "Biennale walk", text: "In Biennale years, venues are a short stroll away." },
    ],
    latitude: 9.9663,
    longitude: 76.2431,
    image: "kashi-art-cafe.jpg",
    imagePosition: null,
  },
  {
    id: "vypeen-backwater-canoe",
    name: "A quiet backwater canoe",
    area: "Kadamakkudy",
    headline: "Paddle past the village, not the crowds.",
    categories: ["Nature", "Adventure", "Local"],
    budget: "₹₹",
    description:
      "Kadamakkudy's islands sit just north of the city yet feel a world away. Village boatmen offer short country-canoe trips through narrow canals, pokkali rice fields and prawn farms.",
    hours: "Boats roughly 7:00 to 17:30",
    bestTime: "Morning or golden hour",
    entryFee: "About ₹500 per canoe, agree before you leave",
    gettingThere: "Drive or auto, about 40 minutes",
    thingsToDo: [
      { title: "Country canoe", text: "An hour through canals too narrow for houseboats." },
      { title: "Toddy shop lunch", text: "Tapioca and spicy fish at a village shap, if you're up for it." },
      { title: "Birdwatch", text: "Kingfishers and egrets along the paddy bunds." },
    ],
    latitude: 10.0606,
    longitude: 76.2617,
    image: "kadamakkudy-backwater-canoe.jpg",
    imagePosition: null,
  },
  {
    id: "kathakali-evening",
    name: "Kathakali, from make-up to stage",
    area: "Fort Kochi",
    headline: "Arrive early. The make-up is half the show.",
    categories: ["Culture"],
    budget: "₹₹",
    description:
      "Small centres in Fort Kochi stage abridged Kathakali performances each evening. Come an hour early to watch performers paint their faces, then stay for a guided explanation of the gestures.",
    hours: "Make-up from 17:00, performance around 18:00",
    bestTime: "Any evening, book the same morning",
    entryFee: "About ₹400 to ₹500",
    gettingThere: "Walkable from most Fort Kochi stays",
    thingsToDo: [
      { title: "Watch make-up", text: "The green pacha faces take an hour of patient work." },
      { title: "Learn mudras", text: "A short intro teaches you to read the hand gestures." },
      { title: "Sit up front", text: "The eye movements are the whole performance. Get close." },
    ],
    latitude: 9.9649,
    longitude: 76.2437,
    image: "kathakali-performance.jpg",
    imagePosition: null,
  },
  {
    id: "hill-palace-tripunithura",
    name: "Hill Palace grounds",
    area: "Tripunithura",
    headline: "A royal archive under old trees.",
    categories: ["History", "Nature"],
    budget: "₹",
    description:
      "Former seat of the Kochi royal family, now a large museum with a deer park and shaded hillside grounds. Good for an unhurried half-day away from the coast.",
    hours: "9:00 to 16:30, closed Mondays",
    bestTime: "Weekday mornings",
    entryFee: "Around ₹50 for adults",
    gettingThere: "Metro to SN Junction, then a short auto",
    thingsToDo: [
      { title: "Royal galleries", text: "Palanquins, crowns and centuries-old manuscripts." },
      { title: "Deer park", text: "A slow loop through the grounds behind the palace." },
      { title: "Temple town", text: "Tripunithura's Poornathrayeesa temple is nearby." },
    ],
    latitude: 9.9526,
    longitude: 76.3637,
    image: "hill-palace-grounds.jpg",
    imagePosition: null,
  },
].map((place) => ({ ...place, isSample: true, isActive: true }));

try {
  const inserted = await db
    .insert(placesTable)
    .values(places)
    .onConflictDoNothing({ target: placesTable.id })
    .returning({ id: placesTable.id });
  console.info(`Seeded ${inserted.length} new Kochi sample places.`);
} finally {
  await pool.end();
}
