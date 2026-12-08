/**
 * SATOSHIS GRID - Storybook (CHILD mode)
 * Built like the signs in a good aquarium and written like a picture book: tap an animal and its card opens
 * with a picture, a small fact file (how big, what it eats, where it lives), a short story to read aloud and
 * a "did you know?". The Bitcoin things (fish, whales, the block) are explained the same way.
 * Everything met once is kept in the animal book (stored only in this browser).
 * Read aloud by a storyteller voice (recordings in assets/voice/<id>-<lang>.mp3, made with Gemini text to speech).
 */

import { getLang } from './i18n.js';

export const ENTRIES = {
    "manta": { img: "manta",
        de: {"name": "Mantarochen", "size": "bis 7 Meter breit", "food": "winziges Plankton", "home": "warme Meere", "story": "Das ist ein Mantarochen. Seine Flossen sehen aus wie Flügel, und er fliegt damit durchs Wasser wie ein Vogel durch die Luft. Ein großer Manta ist so breit wie ein Lastwagen lang ist. Trotzdem ist er ganz sanft: Er frisst nur winzige Tierchen, die im Wasser schweben. Mantas sind sehr neugierig und haben das größte Gehirn von allen Fischen. Und dieser Manta hier gehört dir. Wohin fliegst du mit ihm?", "wow": "Jeder Manta hat ein eigenes Fleckenmuster am Bauch. Daran erkennen Forscher ihn wieder."},
        en: {"name": "Manta ray", "size": "up to 7 metres wide", "food": "tiny plankton", "home": "warm seas", "story": "This is a manta ray. Its fins look like wings, and it flies through the water like a bird through the air. A big manta is as wide as a lorry is long. But it is very gentle: it only eats tiny creatures that float in the water. Mantas are very curious and have the biggest brain of all fish. And this manta is yours. Where will you fly with it?", "wow": "Every manta has its own pattern of spots on its belly. That is how scientists know which one it is."} },
    "octopus": { img: "octopus",
        de: {"name": "Oktopus", "size": "so groß wie du, manche viel größer", "food": "Krabben, Muscheln, Fische", "home": "Höhlen am Meeresboden", "story": "Das ist ein Oktopus. Zähl mal seine Arme: Es sind acht! An jedem Arm sitzen viele Saugnäpfe, damit hält er alles fest. Der Oktopus hat drei Herzen und blaues Blut. Er hat keinen einzigen Knochen, darum kann er sich durch winzige Löcher quetschen. Und er ist richtig schlau: Er kann sogar ein Glas aufschrauben. Wenn er sich erschreckt, spritzt er eine dunkle Tintenwolke ins Wasser und flitzt davon.", "wow": "Ein Oktopus kann seine Farbe ändern. In einer Sekunde sieht er aus wie ein Stein oder wie eine Pflanze."},
        en: {"name": "Octopus", "size": "as big as you, some much bigger", "food": "crabs, shells, fish", "home": "caves on the sea floor", "story": "This is an octopus. Count its arms: there are eight! Each arm has lots of suckers to hold on tight. The octopus has three hearts and blue blood. It has not a single bone, so it can squeeze through tiny holes. And it is really clever: it can even unscrew a jar. When it gets a fright, it squirts a dark cloud of ink into the water and zooms away.", "wow": "An octopus can change its colour. In one second it looks like a stone or like a plant."} },
    "hammerhead": { img: "hammerhead",
        de: {"name": "Hammerhai", "size": "bis 6 Meter lang", "food": "Fische, Rochen, Tintenfische", "home": "warme Meere", "story": "Das ist ein Hammerhai. Schau dir seinen Kopf an: Er ist breit wie ein Hammer! Seine Augen sitzen ganz außen an den Seiten. So kann er fast rundherum sehen, nach oben und nach unten gleichzeitig. Mit seinem breiten Kopf spürt er sogar Fische, die sich im Sand versteckt haben. Hammerhaie sind gern zusammen. Manchmal schwimmen Hunderte von ihnen in einer großen Gruppe.", "wow": "Der Hammerhai spürt den winzigen Strom, den jedes Tier im Körper hat. Wie ein Schatzsucher mit einem Suchgerät."},
        en: {"name": "Hammerhead shark", "size": "up to 6 metres long", "food": "fish, rays, squid", "home": "warm seas", "story": "This is a hammerhead shark. Look at its head: it is wide like a hammer! Its eyes sit far out on the sides. That way it can see almost all around, up and down at the same time. With its wide head it can even feel fish that are hiding in the sand. Hammerheads like company. Sometimes hundreds of them swim together in one big group.", "wow": "The hammerhead feels the tiny electricity that every animal has in its body. Like a treasure hunter with a detector."} },
    "thresher": { img: "thresher",
        de: {"name": "Fuchshai", "size": "bis 6 Meter lang, die Hälfte davon ist Schwanz", "food": "kleine Fische im Schwarm", "home": "das offene Meer", "story": "Das ist ein Fuchshai. Siehst du seine Schwanzflosse? Sie ist so lang wie sein ganzer Körper! Damit macht er etwas Besonderes: Er schlägt sie wie eine Peitsche durchs Wasser. Die kleinen Fische werden davon ganz schwindelig, und dann kann er sie schnappen. Der Fuchshai ist sehr scheu und schwimmt lieber weg, wenn Menschen kommen. Manchmal springt er sogar ganz aus dem Wasser.", "wow": "Sein Schwanzschlag ist so schnell, dass du ihn mit bloßem Auge kaum sehen könntest."},
        en: {"name": "Thresher shark", "size": "up to 6 metres long, half of that is tail", "food": "small fish in schools", "home": "the open sea", "story": "This is a thresher shark. Do you see its tail? It is as long as its whole body! It does something special with it: it cracks it through the water like a whip. That makes the little fish all dizzy, and then it can catch them. The thresher shark is very shy and would rather swim away when people come. Sometimes it even jumps right out of the water.", "wow": "Its tail whip is so fast that you could hardly see it with your eyes."} },
    "whaleshark": { img: "whaleshark",
        de: {"name": "Walhai", "size": "so lang wie ein Bus", "food": "winziges Plankton", "home": "warme Meere", "story": "Das ist ein Walhai, der größte Fisch der ganzen Welt. Er ist so lang wie ein Bus! Aber du brauchst keine Angst zu haben: Der Walhai ist ein sanfter Riese. Er macht sein großes Maul weit auf und schwimmt einfach los. Dabei fängt er winzige Tierchen, kleiner als ein Reiskorn. Auf seinem Rücken hat er viele helle Punkte, wie ein Sternenhimmel.", "wow": "Kein Walhai hat das gleiche Punktemuster wie ein anderer. Es ist wie dein Fingerabdruck."},
        en: {"name": "Whale shark", "size": "as long as a bus", "food": "tiny plankton", "home": "warm seas", "story": "This is a whale shark, the biggest fish in the whole world. It is as long as a bus! But you need not be afraid: the whale shark is a gentle giant. It opens its big mouth wide and just swims along. That is how it catches tiny creatures, smaller than a grain of rice. On its back it has many bright dots, like a starry sky.", "wow": "No whale shark has the same pattern of dots as another. It is like your fingerprint."} },
    "dolphin": { img: "dolphin",
        de: {"name": "Delfin", "size": "so lang wie ein Sofa", "food": "Fische und Tintenfische", "home": "fast alle Meere", "story": "Das ist ein Delfin. Er sieht aus wie ein Fisch, aber er ist keiner! Delfine müssen Luft atmen, genau wie du. Dafür haben sie oben auf dem Kopf ein Loch, das Blasloch. Delfine reden miteinander mit Pfiffen und Klicks. Jeder Delfin hat sogar einen eigenen Pfiff, das ist sein Name. Sie spielen gern, springen aus dem Wasser und reiten auf den Wellen.", "wow": "Wenn ein Delfin schläft, bleibt eine Hälfte von seinem Gehirn wach. Sonst würde er das Luftholen vergessen."},
        en: {"name": "Dolphin", "size": "as long as a sofa", "food": "fish and squid", "home": "almost every sea", "story": "This is a dolphin. It looks like a fish, but it is not one! Dolphins have to breathe air, just like you. For that they have a hole on top of their head, the blowhole. Dolphins talk to each other with whistles and clicks. Every dolphin even has its own whistle, and that is its name. They love to play, jump out of the water and ride on the waves.", "wow": "When a dolphin sleeps, one half of its brain stays awake. Otherwise it would forget to breathe."} },
    "orca": { img: "orca",
        de: {"name": "Orca", "size": "bis 9 Meter lang", "food": "Fische, Robben und mehr", "home": "alle Meere, am liebsten kalte", "story": "Das ist ein Orca. Man nennt ihn auch Schwertwal, wegen der hohen Flosse auf seinem Rücken. Der Orca ist der größte Delfin, den es gibt. Orcas leben in großen Familien und bleiben ihr ganzes Leben zusammen. Oft führt die Oma die Familie an, denn sie weiß am besten, wo es Futter gibt. Jede Orca-Familie hat ihre eigenen Rufe, fast wie eine eigene Sprache.", "wow": "Orcas bringen ihren Kindern das Jagen bei, so wie deine Eltern dir etwas beibringen."},
        en: {"name": "Orca", "size": "up to 9 metres long", "food": "fish, seals and more", "home": "every sea, cold ones best", "story": "This is an orca. People also call it a killer whale, but it is really the biggest dolphin there is. Look at the tall fin on its back. Orcas live in big families and stay together their whole life. Often the grandmother leads the family, because she knows best where the food is. Every orca family has its own calls, almost like its own language.", "wow": "Orcas teach their children how to hunt, just as your parents teach you things."} },
    "narwhal": { img: "narwhal",
        de: {"name": "Narwal", "size": "bis 5 Meter lang, plus Zahn", "food": "Fische und Krabben", "home": "das eiskalte Meer am Nordpol", "story": "Das ist ein Narwal. Er sieht aus wie ein Einhorn aus dem Meer! Aber sein Horn ist gar kein Horn. Es ist ein Zahn, der ganz lang und gedreht aus seinem Mund wächst. Er kann so lang werden wie ein Auto. Narwale leben dort, wo es eiskalt ist, zwischen Eisschollen am Nordpol. Mit ihrem Zahn können sie fühlen, wie kalt und wie salzig das Wasser ist.", "wow": "Früher dachten die Menschen, die Zähne der Narwale wären echte Einhorn-Hörner."},
        en: {"name": "Narwhal", "size": "up to 5 metres long, plus tooth", "food": "fish and shrimp", "home": "the icy sea at the North Pole", "story": "This is a narwhal. It looks like a unicorn of the sea! But its horn is not a horn at all. It is a tooth that grows long and twisted out of its mouth. It can get as long as a car. Narwhals live where it is icy cold, between sheets of ice near the North Pole. With their tooth they can feel how cold and how salty the water is.", "wow": "Long ago people thought narwhal teeth were real unicorn horns."} },
    "turtle": { img: "turtle",
        de: {"name": "Meeresschildkröte", "size": "so groß wie ein Tisch", "food": "Seegras, Quallen, Schwämme", "home": "warme Meere", "story": "Das ist eine Meeresschildkröte. Sie trägt ihr Haus immer auf dem Rücken: ihren Panzer. Mit ihren Flossen paddelt sie ganz ruhig durchs Meer. Schildkröten müssen Luft atmen, aber sie können sehr lange die Luft anhalten. Wenn die Mama Eier legen will, schwimmt sie den ganzen weiten Weg zurück zu dem Strand, an dem sie selbst geboren wurde. Meeresschildkröten gab es schon, als noch die Dinosaurier lebten.", "wow": "Die Babys schlüpfen nachts aus dem Sand und krabbeln ganz allein zum Meer."},
        en: {"name": "Sea turtle", "size": "as big as a table", "food": "sea grass, jellyfish, sponges", "home": "warm seas", "story": "This is a sea turtle. It always carries its house on its back: its shell. With its flippers it paddles calmly through the sea. Turtles have to breathe air, but they can hold their breath for a very long time. When the mum wants to lay eggs, she swims all the long way back to the beach where she was born herself. Sea turtles were already here when the dinosaurs were alive.", "wow": "The babies hatch from the sand at night and crawl to the sea all on their own."} },
    "puffer": { img: "puffer",
        de: {"name": "Kugelfisch", "size": "so groß wie ein Fußball, wenn er dick ist", "food": "Muscheln, Krabben, Schnecken", "home": "warme Meere und Riffe", "story": "Das ist ein Kugelfisch. Meistens sieht er aus wie ein ganz normaler kleiner Fisch. Aber pass auf, wenn er sich erschreckt! Dann schluckt er ganz schnell viel Wasser und wird kugelrund wie ein Ball. So passt er in kein Maul mehr hinein. Viele Kugelfische haben auch noch Stacheln und sind sehr giftig. Darum lassen ihn die anderen Tiere lieber in Ruhe.", "wow": "Ein Kugelfisch-Papa malt mit seinen Flossen wunderschöne Kreise in den Sand, um eine Freundin zu finden."},
        en: {"name": "Pufferfish", "size": "as big as a football when puffed up", "food": "shells, crabs, snails", "home": "warm seas and reefs", "story": "This is a pufferfish. Most of the time it looks like a normal little fish. But watch out when it gets a fright! Then it quickly swallows lots of water and turns round like a ball. That way it does not fit into any mouth. Many pufferfish also have spikes and are very poisonous. So the other animals would rather leave it alone.", "wow": "A pufferfish dad draws beautiful circles in the sand with his fins to find a girlfriend."} },
    "jelly": { img: "jelly",
        de: {"name": "Qualle", "size": "von winzig klein bis größer als du", "food": "winzige Tierchen", "home": "alle Meere", "story": "Das ist eine Qualle. Sie hat kein Herz, kein Gehirn und keinen einzigen Knochen. Sie besteht fast nur aus Wasser, wie Wackelpudding. Mit ihrem Schirm pumpt sie sich langsam durchs Meer: auf und zu, auf und zu. Unten hängen ihre langen Fäden, die Tentakel. Die können brennen, darum fasst man Quallen lieber nicht an. Quallen gab es schon lange vor den Dinosauriern.", "wow": "Manche Quallen leuchten im Dunkeln, ganz von allein."},
        en: {"name": "Jellyfish", "size": "from tiny to bigger than you", "food": "tiny creatures", "home": "every sea", "story": "This is a jellyfish. It has no heart, no brain and not a single bone. It is almost all water, like jelly. With its bell it slowly pumps itself through the sea: open and shut, open and shut. Below hang its long threads, the tentacles. They can sting, so it is better not to touch a jellyfish. Jellyfish were here long before the dinosaurs.", "wow": "Some jellyfish glow in the dark, all by themselves."} },
    "seahorse": { img: "seahorse",
        de: {"name": "Seepferdchen", "size": "so klein wie deine Hand", "food": "winzige Krebschen", "home": "Seegras und Korallen", "story": "Das ist ein Seepferdchen. Sein Kopf sieht aus wie bei einem kleinen Pferd, aber es ist ein Fisch! Es schwimmt aufrecht und ganz, ganz langsam. Damit die Strömung es nicht wegträgt, hält es sich mit seinem Ringelschwanz an einer Pflanze fest. Und jetzt kommt etwas Besonderes: Bei den Seepferdchen bekommt der Papa die Babys. Er trägt sie in einer Tasche an seinem Bauch, bis sie groß genug sind.", "wow": "Ein Seepferdchen kann mit einem Auge nach vorn und mit dem anderen nach hinten schauen."},
        en: {"name": "Seahorse", "size": "as small as your hand", "food": "tiny shrimp", "home": "sea grass and corals", "story": "This is a seahorse. Its head looks like a little horse, but it is a fish! It swims upright and very, very slowly. So the current does not carry it away, it holds on to a plant with its curly tail. And now something special: with seahorses, the dad has the babies. He carries them in a pouch on his tummy until they are big enough.", "wow": "A seahorse can look forward with one eye and backward with the other."} },
    "crab": { img: "crab",
        de: {"name": "Krabbe", "size": "von winzig bis so groß wie ein Teller", "food": "fast alles, was sie findet", "home": "Meeresboden und Strand", "story": "Das ist eine Krabbe. Schau mal, wie sie läuft: nicht nach vorn, sondern seitwärts! Sie hat zehn Beine, und die zwei vorderen sind Scheren. Damit kann sie kneifen und ihr Essen festhalten. Ihr harter Panzer schützt sie wie eine Ritterrüstung. Aber der Panzer wächst nicht mit. Wenn er zu klein wird, schlüpft die Krabbe einfach heraus und bekommt einen neuen.", "wow": "Die Augen der Krabbe sitzen auf kleinen Stielen. Kannst du auch seitwärts laufen wie eine Krabbe?"},
        en: {"name": "Crab", "size": "from tiny to as big as a plate", "food": "almost anything it finds", "home": "sea floor and beach", "story": "This is a crab. Look how it walks: not forward, but sideways! It has ten legs, and the two in front are claws. With them it can pinch and hold its food. Its hard shell protects it like a suit of armour. But the shell does not grow. When it gets too small, the crab simply slips out and gets a new one.", "wow": "The crab has its eyes on little stalks. Can you walk sideways like a crab too?"} },
    "fish-small": { img: "fish-small",
        de: {"name": "Kleiner Fisch", "size": "eine kleine Zahlung", "food": "", "home": "das Bitcoin-Netz", "story": "Dieser kleine Fisch ist etwas ganz Besonderes: Er ist eine Bitcoin-Zahlung. Bitcoin ist Geld, das im Internet lebt. Man kann es nicht anfassen, aber man kann es verschicken, überallhin auf der Welt. Immer wenn irgendwo ein Mensch Bitcoin verschickt, schwimmt hier ein neuer Fisch los. Alle Fische, die du siehst, sind echt. Sie passieren genau jetzt, in diesem Moment.", "wow": "Die Fische schwimmen zum leuchtenden Würfel. Dort werden sie aufgeschrieben, damit nichts verloren geht."},
        en: {"name": "Little fish", "size": "a small payment", "food": "", "home": "the Bitcoin network", "story": "This little fish is something very special: it is a Bitcoin payment. Bitcoin is money that lives on the internet. You cannot touch it, but you can send it, anywhere in the world. Every time a person somewhere sends Bitcoin, a new fish starts swimming here. All the fish you see are real. They are happening right now, in this very moment.", "wow": "The fish swim to the glowing cube. There they are written down so nothing gets lost."} },
    "fish-medium": { img: "fish-medium",
        de: {"name": "Großer Fisch", "size": "eine größere Zahlung", "food": "", "home": "das Bitcoin-Netz", "story": "Dieser große, lila Fisch ist auch eine Bitcoin-Zahlung, aber eine größere. Hier gilt eine einfache Regel: Je mehr Bitcoin jemand verschickt, desto größer ist das Tier. Kleine Zahlungen sind kleine Fische. Größere Zahlungen sind große Fische. Und die allergrößten Zahlungen? Das sind die Wale!", "wow": "Niemand kann einen Fisch aufhalten oder zurückholen. Was einmal losgeschwommen ist, kommt an."},
        en: {"name": "Big fish", "size": "a bigger payment", "food": "", "home": "the Bitcoin network", "story": "This big purple fish is a Bitcoin payment too, but a bigger one. There is a simple rule here: the more Bitcoin someone sends, the bigger the animal. Small payments are little fish. Bigger payments are big fish. And the very biggest payments? Those are the whales!", "wow": "Nobody can stop a fish or call it back. Once it has set off, it arrives."} },
    "humpback": { img: "whale-humpback",
        de: {"name": "Buckelwal", "size": "so lang wie ein Bus", "food": "winzige Krebse, den Krill", "home": "alle großen Meere", "story": "Das ist ein Buckelwal. Buckelwale sind berühmt für ihre Lieder. Sie singen stundenlang, und andere Wale können sie noch ganz weit weg hören. Obwohl er so lang ist wie ein Bus, kann der Buckelwal aus dem Wasser springen und mit einem riesigen Platsch wieder hineinfallen. Er frisst winzige Krebse und braucht davon jeden Tag eine ganze Menge. In unserem Meer bedeutet ein Buckelwal: Jemand hat gerade sehr viele Bitcoin verschickt.", "wow": "Buckelwale machen einen Kreis aus Luftblasen um ihr Futter. Das ist wie ein Netz aus Blasen."},
        en: {"name": "Humpback whale", "size": "as long as a bus", "food": "tiny shrimp called krill", "home": "all the big seas", "story": "This is a humpback whale. Humpback whales are famous for their songs. They sing for hours, and other whales can hear them from very far away. Although it is as long as a bus, the humpback can jump out of the water and fall back in with a giant splash. It eats tiny shrimp and needs a whole lot of them every day. In our sea a humpback whale means: someone has just sent a great many Bitcoin.", "wow": "Humpback whales blow a ring of bubbles around their food. It works like a net made of bubbles."} },
    "sperm": { img: "whale-sperm",
        de: {"name": "Pottwal", "size": "so lang wie zwei Busse hintereinander", "food": "Tintenfische aus der Tiefe", "home": "alle tiefen Meere", "story": "Das ist ein Pottwal. Er hat den größten Kopf und das größte Gehirn von allen Tieren auf der Erde. Der Pottwal ist der beste Taucher: Er taucht ganz tief hinunter, dorthin, wo es stockdunkel ist. Dort unten jagt er riesige Tintenfische. Dabei kann er über eine Stunde lang die Luft anhalten. In unserem Meer kommt der Pottwal nur, wenn jemand ganz besonders viele Bitcoin verschickt.", "wow": "Pottwale schlafen im Stehen. Sie hängen dann senkrecht im Wasser wie große Säulen."},
        en: {"name": "Sperm whale", "size": "as long as two buses in a row", "food": "squid from the deep", "home": "all the deep seas", "story": "This is a sperm whale. It has the biggest head and the biggest brain of any animal on Earth. The sperm whale is the best diver: it dives far down to where it is pitch dark. Down there it hunts giant squid. It can hold its breath for more than an hour. In our sea the sperm whale only comes when someone sends an especially large amount of Bitcoin.", "wow": "Sperm whales sleep standing up. They hang upright in the water like big pillars."} },
    "megalodon": { img: "whale-shark",
        de: {"name": "Megalodon", "size": "so lang wie zwei Busse, vielleicht noch länger", "food": "früher: Wale", "home": "ausgestorben, es gibt ihn nicht mehr", "story": "Das ist der Megalodon, der größte Hai, der jemals gelebt hat. Aber keine Sorge: Es gibt ihn schon seit Millionen von Jahren nicht mehr. Er ist ausgestorben, genau wie die Dinosaurier. Wir wissen nur von ihm, weil Menschen seine Zähne gefunden haben. Ein einziger Zahn war so groß wie deine ganze Hand! In unserem Meer taucht der Megalodon nur ganz selten auf: nur bei den allergrößten Bitcoin-Zahlungen.", "wow": "Der Name Megalodon bedeutet „großer Zahn“."},
        en: {"name": "Megalodon", "size": "as long as two buses, maybe longer", "food": "long ago: whales", "home": "extinct, it is not around any more", "story": "This is the megalodon, the biggest shark that ever lived. But do not worry: it has been gone for millions of years. It is extinct, just like the dinosaurs. We only know about it because people found its teeth. A single tooth was as big as your whole hand! In our sea the megalodon appears only very rarely: only for the very biggest Bitcoin payments.", "wow": "The name megalodon means \"big tooth\"."} },
    "kelp-giant": { img: "kelp-giant",
        de: {"name": "Riesentang", "size": "so hoch wie ein Hochhaus", "food": "Sonnenlicht", "home": "kühle Meere, an Felsen festgewachsen", "story": "Das ist Riesentang. Er sieht aus wie eine Pflanze, aber er ist eine Alge. Und was für eine! Riesentang wächst schneller als fast alles andere auf der Welt: an einem einzigen Tag so viel, wie dein Arm lang ist. Viele Tangpflanzen zusammen bilden einen richtigen Wald unter Wasser. In diesem Wald verstecken sich Fische, Krabben und sogar Robben. Tang braucht kein Futter. Er lebt vom Sonnenlicht, genau wie die Bäume an Land.", "wow": "Seeotter wickeln sich zum Schlafen in Tang ein. So treiben sie nachts nicht davon."},
        en: {"name": "Giant kelp", "size": "as tall as a tower block", "food": "sunlight", "home": "cool seas, holding on to rocks", "story": "This is giant kelp. It looks like a plant, but it is an alga. And what an alga! Giant kelp grows faster than almost anything else in the world: in a single day as much as your arm is long. Many kelp plants together make a real forest under water. In this forest fish, crabs and even seals hide. Kelp needs no food. It lives on sunlight, just like the trees on land.", "wow": "Sea otters wrap themselves in kelp to sleep. That way they do not drift away at night."} },
    "kelp-bladder": { img: "kelp-bladder",
        de: {"name": "Blasentang", "size": "so lang wie dein Arm", "food": "Sonnenlicht", "home": "Küsten und Felsen", "story": "Das ist Blasentang. Siehst du die kleinen Kugeln an seinen Blättern? Das sind Luftblasen. Sie wirken wie winzige Schwimmflügel: Sie ziehen den Tang nach oben, zum Licht. Denn ohne Licht kann er nicht leben. Wenn das Wasser bei Ebbe weggeht, liegt der Blasentang einfach auf den Steinen und wartet. Kommt das Wasser zurück, richtet er sich wieder auf. Am Strand kannst du ihn manchmal finden. Wenn du auf eine Blase drückst, macht es leise „Plopp“.", "wow": "In unserem Meer leuchten die Blasen wie kleine Laternen. Im echten Meer sind sie braun-grün."},
        en: {"name": "Bladderwrack", "size": "as long as your arm", "food": "sunlight", "home": "coasts and rocks", "story": "This is bladderwrack. Do you see the little balls on its leaves? They are air bubbles. They work like tiny armbands: they pull the seaweed up, toward the light. Because without light it cannot live. When the water goes away at low tide, the bladderwrack simply lies on the stones and waits. When the water comes back, it stands up again. Sometimes you can find it on the beach. If you press a bubble, it quietly goes \"pop\".", "wow": "In our sea the bubbles glow like little lanterns. In the real sea they are brown-green."} },
    "kelp-feather": { img: "kelp-feather",
        de: {"name": "Federalge", "size": "so groß wie deine Hand bis so lang wie du", "food": "Sonnenlicht", "home": "warme Meere, auf Sand und Fels", "story": "Das ist eine Federalge. Ihre Blätter sehen aus wie Vogelfedern oder wie kleine Farne. Und jetzt kommt etwas Verrücktes: Die ganze Alge besteht aus nur einer einzigen Zelle! Dein Körper hat viele Millionen Zellen, so winzig, dass du sie nicht sehen kannst. Die Federalge hat nur eine, und die ist riesig. Sie kriecht mit Ausläufern über den Meeresboden, ein bisschen so wie Erdbeerpflanzen im Garten.", "wow": "Wenn ein Stück von einer Federalge abbricht, wächst daraus einfach eine neue."},
        en: {"name": "Feather alga", "size": "from as big as your hand to as long as you", "food": "sunlight", "home": "warm seas, on sand and rock", "story": "This is a feather alga. Its leaves look like bird feathers or like little ferns. And now something crazy: the whole alga is made of just one single cell! Your body has many millions of cells, so tiny that you cannot see them. The feather alga has only one, and it is huge. It creeps across the sea floor with runners, a bit like strawberry plants in the garden.", "wow": "When a piece of a feather alga breaks off, a new one simply grows from it."} },
    "coral": { img: "coral",
        de: {"name": "Korallen", "size": "jedes Tierchen kleiner als ein Reiskorn, das Riff riesengroß", "food": "winzige Tierchen und Sonnenlicht", "home": "warmes, flaches, klares Wasser", "story": "Das sind Korallen. Sie sehen aus wie bunte Pflanzen oder Steine. Aber sie sind Tiere! Eine Koralle besteht aus Tausenden winziger Tierchen, die Polypen heißen. Jedes baut sich ein kleines Haus aus Kalk. Haus an Haus, viele hundert Jahre lang: So entsteht ein Riff, eine ganze Stadt unter Wasser. In so einer Stadt wohnen mehr verschiedene Tiere als fast überall sonst im Meer. In den Korallen leben winzige Algen. Sie machen aus Sonnenlicht Futter und teilen es mit der Koralle.", "wow": "Das größte Korallenriff der Welt ist so groß, dass man es aus dem Weltall sehen kann."},
        en: {"name": "Corals", "size": "each little animal smaller than a grain of rice, the reef enormous", "food": "tiny creatures and sunlight", "home": "warm, shallow, clear water", "story": "These are corals. They look like colourful plants or stones. But they are animals! A coral is made of thousands of tiny creatures called polyps. Each one builds itself a little house of chalk. House next to house, for many hundreds of years: that is how a reef grows, a whole city under water. More different animals live in such a city than almost anywhere else in the sea. Tiny algae live inside the corals. They make food from sunlight and share it with the coral.", "wow": "The biggest coral reef in the world is so big that you can see it from space."} },
    "block": { img: null,
        de: {"name": "Der Block", "size": "eine Schatzkiste voller Zahlungen", "food": "", "home": "die Blockchain", "story": "Der leuchtende Würfel ist ein Bitcoin-Block. Stell ihn dir vor wie eine Schatzkiste. Alle Fische, also alle Zahlungen, werden dort hineingepackt. Ungefähr alle zehn Minuten ist eine Kiste voll. Dann wird sie für immer verschlossen, und niemand kann mehr etwas daran ändern. Danach kommt gleich die nächste Kiste. Alle Kisten hängen aneinander wie eine lange Kette. Diese Kette nennt man Blockchain.", "wow": "Bis heute sind schon fast eine Million Kisten voll geworden. Die erste war im Jahr 2009 fertig."},
        en: {"name": "The block", "size": "a treasure chest full of payments", "food": "", "home": "the blockchain", "story": "The glowing cube is a Bitcoin block. Think of it as a treasure chest. All the fish, that is all the payments, are packed into it. About every ten minutes a chest is full. Then it is locked forever, and nobody can change anything in it. Right after that the next chest comes. All the chests hang together like a long chain. That chain is called the blockchain.", "wow": "So far almost a million chests have been filled. The first one was finished in the year 2009."} },
};

// Every entry is recorded in German and English by one warm storyteller voice (assets/voice/<id>-<lang>.mp3).
const RECORDED = { has: (key) => !!ENTRIES[key.replace(/-(de|en)$/, '')] };

const KEY = 'satoshisgrid_book';
let found = new Set();
try { found = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { /* storage blocked */ }
const listeners = new Set();
let player = null;
let card = null;
let onNarration = () => {};
/** fn(true) when the storyteller starts, fn(false) when he stops: the music steps back meanwhile */
export function setNarrationHook(fn) { onNarration = fn; }
let labels = { size: 'Size', food: 'Food', home: 'Home', wow: 'Did you know?' };

const lang = () => (getLang() === 'de' ? 'de' : 'en');
export function entry(id) { return ENTRIES[id]?.[lang()] || null; }
export function label(id) { return entry(id)?.name || ''; }
export function discovered(id) { return found.has(id); }

function mark(id) {
    if (found.has(id) || !ENTRIES[id]) return;
    found.add(id);
    try { localStorage.setItem(KEY, JSON.stringify([...found])); } catch (e) { /* storage blocked */ }
    listeners.forEach((fn) => fn(id));
}

export function hush() { if (player) { player.pause(); player = null; onNarration(false); } }

/** Play the recording for this entry, if there is one. */
function speak(id, muted) {
    hush();
    const key = `${id}-${lang()}`;
    if (muted || !RECORDED.has(key)) return false;
    player = new Audio(new URL(`../assets/voice/${key}.mp3`, import.meta.url).href);
    const mine = player;
    onNarration(true);
    mine.addEventListener('ended', () => { if (player === mine) { player = null; onNarration(false); } });
    player.play().catch(() => { if (player === mine) { player = null; onNarration(false); } });
    return true;
}

/** Met in passing: remember it and return its name (for a small caption). */
export function meet(id) { mark(id); return label(id); }

/** Tapped: open its card and, if recorded, read it aloud. */
export function tell(id, { muted = false } = {}) {
    const e = entry(id);
    if (!e) return;
    mark(id);
    card?.remove();
    const img = ENTRIES[id].img;
    card = document.createElement('div');
    card.className = 'story-card';
    const row = (k) => (e[k] ? `<div class="story-fact"><span>${labels[k]}</span><b>${e[k]}</b></div>` : '');
    card.innerHTML = `
        <button type="button" class="story-close" aria-label="Close">×</button>
        <button type="button" class="story-play" aria-label="Play">▶</button>
        <div class="story-pic">${img ? `<img src="assets/${img}.webp" alt="">` : '<span class="book-cube">₿</span>'}</div>
        <div class="story-body">
            <h2>${e.name}</h2>
            <div class="story-facts">${row('size')}${row('food')}${row('home')}</div>
            <p class="story-text">${e.story}</p>
            <p class="story-wow"><span>${labels.wow}</span> ${e.wow}</p>
        </div>`;
    document.body.appendChild(card);
    card.querySelector('.story-close').addEventListener('click', closeCard);
    // The round button reads the card again (or stops the reading)
    const playBtn = card.querySelector('.story-play');
    const sync = () => { playBtn.textContent = player && !player.paused ? '❚❚' : '▶'; };
    const start = () => { if (speak(id, false)) { player.addEventListener('ended', sync); player.addEventListener('pause', sync); player.addEventListener('playing', sync); } sync(); };
    playBtn.addEventListener('click', () => { if (player && !player.paused) { hush(); sync(); } else start(); });
    if (!muted) start();
}

export function closeCard() { hush(); card?.remove(); card = null; }
export function cardOpen() { return !!card; }

/** The animal book: a picture for everything met so far, a shadow for everything still to find. */
export function mountBook({ title, hint, words }) {
    if (words) labels = words;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'book-btn';
    btn.setAttribute('aria-label', title);
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C6.5 4.3 9.5 4.3 12 6c2.500-1.700 5.500-1.700 8-.500V18c-2.500-1.200-5.500-1.200-8 .500-2.500-1.700-5.500-1.700-8-.500V5.500z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 6v12.500" stroke="currentColor" stroke-width="1.600"/></svg><span class="book-count"></span>';
    const panel = document.createElement('div');
    panel.className = 'book-panel hidden';
    panel.innerHTML = `<div class="book-head"><span class="book-title">${title}</span><button type="button" class="book-close" aria-label="Close">×</button></div><div class="book-grid"></div><p class="book-hint">${hint}</p>`;
    document.body.append(btn, panel);
    const grid = panel.querySelector('.book-grid');
    const render = () => {
        grid.innerHTML = Object.keys(ENTRIES).map((id) => {
            const e = ENTRIES[id], on = found.has(id);
            const pic = e.img ? `<img src="assets/${e.img}.webp" alt="" loading="lazy">` : '<span class="book-cube">₿</span>';
            return `<button type="button" class="book-item${on ? ' on' : ''}" data-id="${id}">${pic}<span>${on ? label(id) : '?'}</span></button>`;
        }).join('');
        btn.querySelector('.book-count').textContent = `${found.size}/${Object.keys(ENTRIES).length}`;
    };
    render();
    listeners.add(() => { render(); btn.classList.remove('new'); void btn.offsetWidth; btn.classList.add('new'); });
    btn.addEventListener('click', () => { render(); panel.classList.toggle('hidden'); });
    panel.querySelector('.book-close').addEventListener('click', () => panel.classList.add('hidden'));
    grid.addEventListener('click', (ev) => {
        const item = ev.target.closest('.book-item.on');
        if (item) { panel.classList.add('hidden'); tell(item.dataset.id); }
    });
    return { remove() { btn.remove(); panel.remove(); closeCard(); } };
}
