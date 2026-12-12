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
  ["Cold", "Hot"],
  ["Underrated", "Overrated"],
  ["Smells bad", "Smells good"],
  ["Useless superpower", "Useful superpower"],
  ["Boring hobby", "Thrilling hobby"],
  ["Worst pizza topping", "Best pizza topping"],
  ["Easy to spell", "Hard to spell"],
  ["Normal pet", "Weird pet"],
  ["Whisper quiet", "Ear-splitting"],
  ["Tiny", "Gigantic"],
  ["Cheap", "Fancy"],
  ["Childish", "Grown-up"],
  ["Villain", "Hero"],
  ["Terrible movie", "Masterpiece"],
  ["Rough", "Smooth"],
  ["Squishy", "Rock hard"],
  ["Bad smell in a car", "Good smell in a car"],
  ["Forgettable", "Unforgettable"],
  ["Harmless", "Dangerous"],
  ["Easy job", "Hard job"],
  ["Quick snack", "Full feast"],
  ["Lazy Sunday", "Action-packed Sunday"],
  ["Nobody wants it", "Everybody wants it"],
  ["Ugly animal", "Cute animal"],
  ["Worst breakfast", "Best breakfast"],
  ["Mild", "Spicy"],
  ["Old-fashioned", "Futuristic"],
  ["Indoor activity", "Outdoor activity"],
  ["Bad first date", "Perfect first date"],
  ["Soggy", "Crispy"],
  ["Calm", "Chaotic"],
  ["Short-lived trend", "Timeless classic"],
  ["Sounds fake", "Sounds real"],
  ["Weak", "Strong"],
  ["Bad advice", "Great advice"],
  ["Easy to draw", "Hard to draw"],
  ["Unhealthy", "Healthy"],
  ["Rare", "Everywhere"],
  ["Silly name for a dog", "Serious name for a dog"],
  ["Overpriced", "Bargain"],
  ["Bad sport to watch", "Great sport to watch"],
  ["Sad song", "Happy song"],
  ["Mess", "Tidy"],
  ["Basic", "Extra"],
  ["Slow", "Fast"],
  ["Bad smell at home", "Cozy smell at home"],
  ["Low effort", "High effort"],
  ["Dull color", "Bright color"],
  ["Scary", "Comforting"],
  ["Useless invention", "Life-changing invention"],
  ["Worst chore", "Best chore"],
  ["Mildly annoying", "Unbearably annoying"],
  ["Fragile", "Indestructible"],
  ["Peasant food", "Royal food"],
  ["Ordinary", "Magical"],
  ["Worst day of the week", "Best day of the week"],
  ["Short", "Tall"],
  ["Plain", "Fabulous"],
  ["Small talk topic", "Deep talk topic"],
  ["Sour", "Sweet"],
  ["Bad karaoke song", "Great karaoke song"],
  ["Weird thing to collect", "Normal thing to collect"],
  ["Easy to cook", "Hard to cook"],
  ["Lame Halloween costume", "Epic Halloween costume"],
  ["Cheap date", "Expensive date"],
  ["Nerdy", "Cool"],
  ["Sleepy", "Hyper"],
  ["Bad road trip snack", "Great road trip snack"],
  ["Clumsy", "Graceful"],
  ["Common phobia", "Weird phobia"],
  ["Worst place to nap", "Best place to nap"],
  ["Beginner", "Expert"],
  ["Useless in a zombie apocalypse", "Useful in a zombie apocalypse"],
  ["Dry", "Soaking wet"],
  ["Polite", "Rude"],
  ["Overcooked", "Raw"],
  ["Bad gift", "Great gift"],
  ["Weird ice cream flavor", "Classic ice cream flavor"],
  ["Ancient", "Brand new"],
  ["Quiet animal", "Noisy animal"],
  ["Hard to pronounce", "Easy to pronounce"],
  ["Dark", "Light"],
  ["Underdressed", "Overdressed"],
  ["Bad superhero name", "Great superhero name"],
  ["Free", "Priceless"],
  ["Smelly cheese", "Mild cheese"],
  ["Tastes bad", "Tastes great"],
  ["Lucky", "Unlucky"],
  ["Silent movie", "Blockbuster"],
  ["Weird sandwich", "Perfect sandwich"],
  ["Mediocre", "Legendary"],
  ["Shy", "Show-off"],
  ["Easy to lose", "Impossible to lose"],
  ["Worst board game moment", "Best board game moment"],
  ["Doesn't need a manual", "Definitely needs a manual"],
  ["Gross", "Delicious"],
  ["Flat", "Bouncy"],
  ["Overused word", "Underused word"]
];

// Allows reuse from Node or tests, harmless in the browser.
if (typeof module !== "undefined" && module.exports) {
  module.exports = SPECTRUMS;
}
