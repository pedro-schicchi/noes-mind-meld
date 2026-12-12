/* =========================================================
   Noe's Mind Meld — spectrum cards
   ---------------------------------------------------------
   Each card is a pair: [ "Left end", "Right end" ].
   The left end sits at the left of the dial (0°), the right
   end at the right (180°).

   To add a card, add a line like:
     ["Bad gift", "Great gift"],

   Tip: keep each end short (1–4 words) so it stays readable
   from across the room.

   This file sets a global (var SPECTRUMS) instead of
   using `export`, because ES modules don't load when you
   open index.html straight from disk (file://).
   ========================================================= */

var SPECTRUMS = [
  ["Useless superpower", "Useful superpower"],
  ["Villain", "Hero"],
  ["Acquaintance", "Best friend"],
  ["Bad first date", "Perfect first date"],
  ["Short-lived trend", "Timeless classic"],
  ["Best sport to watch", "Worst sport to watch"],
  ["Honeymoon destination", "Backpackers destination"],
  ["Bad karaoke song", "Great karaoke song"],
  ["Lame Halloween costume", "Epic Halloween costume"],
  ["Boomer", "Gen-Z"],
  ["Night Owl", "Early Bird"],
  ["Finance Bro", "Artsy Guy"],
  ["Green Flag", "Red Flag"],
  ["American", "European"],
  ["White culture", "Black culture"],
  ["Winter glow", "Summer vibes"],
  ["Street smart", "Book smart"],
  ["Life of the Party", "Wallflower"],
  ["Fine to eat after expiration date", "Bad to eat after expiration date"],
  ["Old money", "New money"],
  ["Princess treatment", "Bare minimum"],
  ["Morning routine", "Bedtime ritual"],
  ["Impulse buy", "Carefully researched investment"],
  ["Luxury", "Tacky"],
  ["Childhood nostalgia", "Adult responsibility"],
  ["Mainstream", "Underground"],
  ["Great cold", "Must be piping hot"],
  ["Breakfast food", "Dinner food"],
  ["Good excuse for being late", "Terrible excuse for being late"],
  ["Easy to fight 100 of", "Impossible to fight 1 of"],
  ["Technically legal", "Should be a felony"],
  ["NPC behavior", "Main character energy"],
  ["Could have been an email", "Needs a 2-hour Zoom call"],
  ["Oscar winner", "Popcorn blockbuster"],
  ["Peak human evolution", "Proof we are doomed as a species"],
  ["Things you say at a funeral", "Things you say at a wedding"],
  ["Midlife crisis", "Quarter-life crisis"],
  ["Gets better with age", "Gets worse with age"],
  ["Dad joke", "Genuinely funny"],
  ["Worst thing to Google at 3am", "Best thing to Google at 3am"],
  ["Situationship", "Committed relationship"],
  ["Sounds like a cult", "Sounds like a hobby"],
  ["Rizz", "Cringe flirting"],
  ["Mom would approve", "Mom would pray you don't"],
  ["Deserves to be canceled", "Deserves a comeback"],
  ["For kids", "For adults"],
  ["Forgivable", "Unforgivable"],
  ["Useless body part", "Useful body part"],
  ["Funny prank", "Went too far"],
  ["Bookworm", "Gym rat"],
  ["Fear of missing out", "Need to sit one out"],
  ["Let me try a few buttons", "Definitely needs a manual"],
  ["Would do for $100", "Would do for $1 million"],
  ["Adulting win", "Adulting fail"],
  ["Acceptable to regift", "Never acceptable to regift"],
  ["Fancy restaurant dish", "Gas station snack"],
  ["Things you say to a cop", "Things you say to a toddler"],
  ["Delusional confidence", "Crippling imposter syndrome"],
  ["Things you do alone", "Things you do in front of your in-laws"],
  ["Acceptable at a bachelor party", "Acceptable at a baby shower"],
  ["Sign you're getting old", "Sign you never grew up"],
  ["Nepo baby", "Self-made"],
  ["Weaponized incompetence", "Genuinely trying their best"],
]
  ;

// Allows reuse from Node or tests, harmless in the browser.
if (typeof module !== "undefined" && module.exports) {
  module.exports = SPECTRUMS;
}
