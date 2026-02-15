export const WORD_POOL: string[] = [
  "elephant","volcano","blanket","mirror","cactus","lantern","penguin","canyon",
  "trumpet","glacier","pillow","rocket","mushroom","anchor","hammock","tornado",
  "marble","dolphin","compass","feather","castle","bonfire","parrot","diamond",
  "curtain","goblet","whistle","pyramid","saddle","tulip","iceberg","violin",
  "pretzel","rainbow","helmet","candle","lobster","sandal","puzzle","crystal",
  "giraffe","ribbon","barrel","sunset","walnut","anchor","basket","chimney",
  "dragon","falcon","garlic","harbor","island","jacket","kettle","lemon",
  "magnet","needle","orchid","pepper","quartz","raven","sponge","timber",
  "umbrella","velvet","window","yogurt","zipper","acorn","bridge","cherry",
  "daisy","emerald","fossil","guitar","harpoon","igloo","jungle","kite",
  "ladder","mango","napkin","olive","pliers","rabbit","scroll","throne",
  "urchin","viper","wagon","xylophone","yawn","zebra","apricot","boulder",
  "comet","donkey","ember","flask","gravel","honey","ivory","jigsaw",
  "koala","lotus","meteor","nutmeg","osprey","pebble","quill","rosebud",
  "scarab","tundra","umpire","voyage","walrus","yarn","atlas","blizzard",
  "crayon","dagger","easel","flint","gazelle","heron","inlet","jewel"
]

export function pickRandom(n: number): string[] {
  const shuffled = [...WORD_POOL].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, n)
}
