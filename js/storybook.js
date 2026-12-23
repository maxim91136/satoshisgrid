/**
 * SATOSHIS GRID - Storybook (CALM ride)
 * Built like the signs in a good aquarium and written like a picture book: tap an animal and its card opens
 * with a picture, a small fact file (how big, what it eats, where it lives), a short story to read aloud and
 * a "did you know?". The Bitcoin things (fish, whales, the block) are explained the same way.
 * Everything met once is kept in the animal book (stored only in this browser).
 * Read aloud by a storyteller voice (recordings in assets/voice/<id>-<lang>.mp3, made with Gemini text to speech).
 */

import { getLang, t } from './i18n.js';
import { bandOf, SATS_PER_BTC } from './logic.js';

export const ENTRIES = {
    "manta": { img: "manta",
        de: {"name": "Mantarochen", "size": "bis 7 Meter breit", "food": "winziges Plankton", "home": "warme Meere", "story": "Sieh mal, ein Mantarochen! Seine Flossen sehen aus wie Flügel, und er fliegt damit durchs Wasser wie ein Vogel durch die Luft. Ein großer Manta ist breiter als ein Auto lang ist. Trotzdem ist er ganz sanft: Er frisst nur winzige Tierchen, die im Wasser schweben. Mantas sind sehr neugierig und haben das größte Gehirn von allen Fischen. Und dieser Manta hier gehört dir. Wohin fliegst du mit ihm?", "wow": "Jeder Manta hat ein eigenes Fleckenmuster am Bauch. Daran erkennen Forscher ihn wieder."},
        en: {"name": "Manta ray", "size": "up to 7 metres wide", "food": "tiny plankton", "home": "warm seas", "story": "Look, a manta ray! Its fins look like wings, and it flies through the water like a bird through the air. A big manta is wider than a car is long. But it is very gentle: it only eats tiny creatures that float in the water. Mantas are very curious and have the biggest brain of all fish. And this manta is yours. Where will you fly with it?", "wow": "Every manta has its own pattern of spots on its belly. That is how scientists know which one it is."} },
    "octopus": { img: "octopus",
        de: {"name": "Oktopus", "size": "so groß wie du, manche viel größer", "food": "Krabben, Muscheln, Fische", "home": "Höhlen am Meeresboden", "story": "Vorhang auf für einen echten Zauberkünstler: den Oktopus! Zähl mal seine Arme: Es sind acht! An jedem Arm sitzen viele Saugnäpfe, damit hält er alles fest. Der Oktopus hat drei Herzen und blaues Blut. Er hat keinen einzigen Knochen, darum kann er sich durch winzige Löcher quetschen. Und er ist richtig schlau: Er kann sogar ein Glas aufschrauben. Wenn er sich erschreckt, spritzt er eine dunkle Tintenwolke ins Wasser und flitzt davon.", "wow": "Ein Oktopus kann seine Farbe ändern. In einer Sekunde sieht er aus wie ein Stein oder wie eine Pflanze."},
        en: {"name": "Octopus", "size": "as big as you, some much bigger", "food": "crabs, shellfish, fish", "home": "caves on the sea floor", "story": "Curtain up for a real magician: the octopus! Count its arms: there are eight! Each arm has lots of suckers to hold on tight. The octopus has three hearts and blue blood. It has not a single bone, so it can squeeze through tiny holes. And it is really clever: it can even unscrew a jar. When it gets a fright, it squirts a dark cloud of ink into the water and zooms away.", "wow": "An octopus can change its colour. In one second it looks like a stone or like a plant."} },
    "hammerhead": { img: "hammerhead",
        de: {"name": "Hammerhai", "size": "bis 6 Meter lang", "food": "Fische, Rochen, Tintenfische", "home": "warme Meere", "story": "Ein Hai mit Werkzeug? Fast: Hier kommt der Hammerhai. Schau dir seinen Kopf an: Er ist breit wie ein Hammer! Seine Augen sitzen ganz außen an den Seiten. So kann er fast rundherum sehen, nach oben und nach unten gleichzeitig. Mit seinem breiten Kopf spürt er sogar Fische, die sich im Sand versteckt haben. Hammerhaie sind gern zusammen. Manchmal schwimmen Hunderte von ihnen in einer großen Gruppe.", "wow": "Der Hammerhai spürt den winzigen Strom, den jedes Tier im Körper hat. Wie ein Schatzsucher mit einem Suchgerät."},
        en: {"name": "Hammerhead shark", "size": "up to 6 metres long", "food": "fish, rays, squid", "home": "warm seas", "story": "A shark with a tool? Almost: here comes the hammerhead shark. Look at its head: it is wide like a hammer! Its eyes sit far out on the sides. That way it can see almost all around, up and down at the same time. With its wide head it can even feel fish that are hiding in the sand. Hammerheads like company. Sometimes hundreds of them swim together in one big group.", "wow": "The hammerhead feels the tiny electricity that every animal has in its body. Like a treasure hunter with a detector."} },
    "thresher": { img: "thresher",
        de: {"name": "Fuchshai", "size": "bis 6 Meter lang, die Hälfte davon ist Schwanz", "food": "kleine Fische im Schwarm", "home": "das offene Meer", "story": "Darf ich vorstellen: der Fuchshai. Siehst du seine Schwanzflosse? Sie ist so lang wie sein ganzer Körper! Damit macht er etwas Besonderes: Er schlägt sie wie eine Peitsche durchs Wasser. Die kleinen Fische werden davon ganz schwindelig, und dann kann er sie schnappen. Der Fuchshai ist sehr scheu und schwimmt lieber weg, wenn Menschen kommen. Manchmal springt er sogar ganz aus dem Wasser.", "wow": "Sein Schwanzschlag ist so schnell, dass du ihn mit bloßem Auge kaum sehen könntest."},
        en: {"name": "Thresher shark", "size": "up to 6 metres long, half of that is tail", "food": "small fish in schools", "home": "the open sea", "story": "Meet the thresher shark. Do you see its tail? It is as long as its whole body! It does something special with it: it cracks it through the water like a whip. That makes the little fish all dizzy, and then it can catch them. The thresher shark is very shy and would rather swim away when people come. Sometimes it even jumps right out of the water.", "wow": "Its tail whip is so fast that you could hardly see it with your eyes."} },
    "whaleshark": { img: "whaleshark",
        de: {"name": "Walhai", "size": "so lang wie ein Bus", "food": "winziges Plankton", "home": "warme Meere", "story": "Jetzt wird es riesig: der Walhai, der größte Fisch der ganzen Welt. Er ist so lang wie ein Bus! Aber du brauchst keine Angst zu haben: Der Walhai ist ein sanfter Riese. Er macht sein großes Maul weit auf und schwimmt einfach los. Dabei fängt er winzige Tierchen, kleiner als ein Reiskorn. Auf seinem Rücken hat er viele helle Punkte, wie ein Sternenhimmel.", "wow": "Kein Walhai hat das gleiche Punktemuster wie ein anderer. Es ist wie dein Fingerabdruck."},
        en: {"name": "Whale shark", "size": "as long as a bus", "food": "tiny plankton", "home": "warm seas", "story": "Now it gets huge: the whale shark, the biggest fish in the whole world. It is as long as a bus! But you need not be afraid: the whale shark is a gentle giant. It opens its big mouth wide and just swims along. That is how it catches tiny creatures, smaller than a grain of rice. On its back it has many bright dots, like a starry sky.", "wow": "No whale shark has the same pattern of dots as another. It is like your fingerprint."} },
    "dolphin": { img: "dolphin",
        de: {"name": "Delfin", "size": "so lang wie ein Sofa", "food": "Fische und Tintenfische", "home": "fast alle Meere", "story": "Pfiff, klick, pfiff: Ein Delfin sagt Hallo! Er sieht aus wie ein Fisch, aber er ist keiner! Delfine müssen Luft atmen, genau wie du. Dafür haben sie oben auf dem Kopf ein Loch, das Blasloch. Delfine reden miteinander mit Pfiffen und Klicks. Jeder Delfin hat sogar einen eigenen Pfiff, das ist sein Name. Sie spielen gern, springen aus dem Wasser und reiten auf den Wellen.", "wow": "Wenn ein Delfin schläft, bleibt eine Hälfte von seinem Gehirn wach. Sonst würde er das Luftholen vergessen."},
        en: {"name": "Dolphin", "size": "as long as a sofa", "food": "fish and squid", "home": "almost every sea", "story": "Whistle, click, whistle: a dolphin says hello! It looks like a fish, but it is not one! Dolphins have to breathe air, just like you. For that they have a hole on top of their head, the blowhole. Dolphins talk to each other with whistles and clicks. Every dolphin even has its own whistle, and that is its name. They love to play, jump out of the water and ride on the waves.", "wow": "When a dolphin sleeps, one half of its brain stays awake. Otherwise it would forget to breathe."} },
    "orca": { img: "orca",
        de: {"name": "Orca", "size": "bis 9 Meter lang", "food": "Fische, Robben und mehr", "home": "alle Meere, am liebsten kalte", "story": "Schwarz und weiß wie ein Panda, nur viel größer: der Orca. Man nennt ihn auch Schwertwal, wegen der hohen Flosse auf seinem Rücken. Der Orca ist der größte Delfin, den es gibt. Orcas leben in großen Familien und bleiben ihr ganzes Leben zusammen. Oft führt die Oma die Familie an, denn sie weiß am besten, wo es Futter gibt. Jede Orca-Familie hat ihre eigenen Rufe, fast wie eine eigene Sprache.", "wow": "Orcas bringen ihren Kindern das Jagen bei, so wie deine Eltern dir etwas beibringen."},
        en: {"name": "Orca", "size": "up to 9 metres long", "food": "fish, seals and more", "home": "every sea, cold ones best", "story": "Black and white like a panda, only much bigger: the orca. People also call it a killer whale, but it is really the biggest dolphin there is. Look at the tall fin on its back. Orcas live in big families and stay together their whole life. Often the grandmother leads the family, because she knows best where the food is. Every orca family has its own calls, almost like its own language.", "wow": "Orcas teach their children how to hunt, just as your parents teach you things."} },
    "narwhal": { img: "narwhal",
        de: {"name": "Narwal", "size": "bis 5 Meter lang, plus Zahn", "food": "Fische, Tintenfische und Garnelen", "home": "das eiskalte Meer am Nordpol", "story": "Ein ganz seltener Gast: der Narwal. Er sieht aus wie ein Einhorn aus dem Meer! Aber sein Horn ist gar kein Horn. Es ist ein Zahn, der ganz lang und gedreht aus seinem Mund wächst. Er kann bis zu drei Meter lang werden, länger als ein Erwachsener groß ist. Narwale leben dort, wo es eiskalt ist, zwischen Eisschollen am Nordpol. Forscher glauben, dass sie mit ihrem Zahn fühlen können, wie kalt und wie salzig das Wasser ist.", "wow": "Früher dachten die Menschen, die Zähne der Narwale wären echte Einhorn-Hörner."},
        en: {"name": "Narwhal", "size": "up to 5 metres long, plus tooth", "food": "fish, squid and shrimp", "home": "the icy sea at the North Pole", "story": "A very rare guest: the narwhal. It looks like a unicorn of the sea! But its horn is not a horn at all. It is a tooth that grows long and twisted out of its mouth. It can grow up to three metres long, longer than a grown-up is tall. Narwhals live where it is icy cold, between sheets of ice near the North Pole. Scientists think that with their tooth they can feel how cold and how salty the water is.", "wow": "Long ago people thought narwhal teeth were real unicorn horns."} },
    "turtle": { img: "turtle",
        de: {"name": "Meeresschildkröte", "size": "so groß wie ein Tisch", "food": "Seegras, Quallen, Schwämme", "home": "warme Meere", "story": "Nur keine Eile: Die Meeresschildkröte hat alle Zeit der Welt. Sie trägt ihr Haus immer auf dem Rücken: ihren Panzer. Mit ihren Flossen paddelt sie ganz ruhig durchs Meer. Schildkröten müssen Luft atmen, aber sie können sehr lange die Luft anhalten. Wenn die Mama Eier legen will, schwimmt sie den ganzen weiten Weg zurück zu dem Strand, an dem sie selbst geboren wurde. Meeresschildkröten gab es schon, als noch die Dinosaurier lebten.", "wow": "Die Babys schlüpfen nachts aus dem Sand und krabbeln ganz allein zum Meer."},
        en: {"name": "Sea turtle", "size": "as big as a table", "food": "sea grass, jellyfish, sponges", "home": "warm seas", "story": "No hurry: the sea turtle has all the time in the world. It always carries its house on its back: its shell. With its flippers it paddles calmly through the sea. Turtles have to breathe air, but they can hold their breath for a very long time. When the mum wants to lay eggs, she swims all the long way back to the beach where she was born herself. Sea turtles were already here when the dinosaurs were alive.", "wow": "The babies hatch from the sand at night and crawl to the sea all on their own."} },
    "puffer": { img: "puffer",
        de: {"name": "Kugelfisch", "size": "so groß wie ein Fußball, wenn er dick ist", "food": "Muscheln, Krabben, Schnecken", "home": "warme Meere und Riffe", "story": "Klein, aber mit einem tollen Trick: der Kugelfisch. Meistens sieht er aus wie ein ganz normaler kleiner Fisch. Aber pass auf, wenn er sich erschreckt! Dann schluckt er ganz schnell viel Wasser und wird kugelrund wie ein Ball. So passt er in kein Maul mehr hinein. Viele Kugelfische haben auch noch Stacheln und sind sehr giftig. Darum lassen ihn die anderen Tiere lieber in Ruhe.", "wow": "Ein Kugelfisch-Papa malt mit seinen Flossen wunderschöne Kreise in den Sand, um eine Freundin zu finden."},
        en: {"name": "Pufferfish", "size": "as big as a football when puffed up", "food": "shellfish, crabs, snails", "home": "warm seas and reefs", "story": "Small, but with a great trick: the pufferfish. Most of the time it looks like a normal little fish. But watch out when it gets a fright! Then it quickly swallows lots of water and turns round like a ball. That way it does not fit into any mouth. Many pufferfish also have spikes and are very poisonous. So the other animals would rather leave it alone.", "wow": "A pufferfish dad draws beautiful circles in the sand with his fins to find a girlfriend."} },
    "jelly": { img: "jelly",
        de: {"name": "Qualle", "size": "von winzig klein bis größer als du", "food": "winzige Tierchen", "home": "alle Meere", "story": "Sie schwebt durchs Wasser wie ein Fallschirm aus Glas: die Qualle. Sie hat kein Herz, kein Gehirn und keinen einzigen Knochen. Sie besteht fast nur aus Wasser, wie Wackelpudding. Mit ihrem Schirm pumpt sie sich langsam durchs Meer: auf und zu, auf und zu. Unten hängen ihre langen Fäden, die Tentakel. Die können brennen, darum fasst man Quallen lieber nicht an. Quallen gab es schon lange vor den Dinosauriern.", "wow": "Manche Quallen leuchten im Dunkeln, ganz von allein."},
        en: {"name": "Jellyfish", "size": "from tiny to bigger than you", "food": "tiny creatures", "home": "every sea", "story": "It floats through the water like a parachute made of glass: the jellyfish. It has no heart, no brain and not a single bone. It is almost all water, like jelly. With its bell it slowly pumps itself through the sea: open and shut, open and shut. Below hang its long threads, the tentacles. They can sting, so it is better not to touch a jellyfish. Jellyfish were here long before the dinosaurs.", "wow": "Some jellyfish glow in the dark, all by themselves."} },
    "seahorse": { img: "seahorse",
        de: {"name": "Seepferdchen", "size": "so klein wie deine Hand", "food": "winzige Krebschen", "home": "Seegras und Korallen", "story": "Wie süß, ein Seepferdchen! Sein Kopf sieht aus wie bei einem kleinen Pferd, aber es ist ein Fisch! Es schwimmt aufrecht und ganz, ganz langsam. Damit die Strömung es nicht wegträgt, hält es sich mit seinem Ringelschwanz an einer Pflanze fest. Und jetzt kommt etwas Besonderes: Bei den Seepferdchen bekommt der Papa die Babys. Er trägt sie in einer Tasche an seinem Bauch, bis sie groß genug sind.", "wow": "Ein Seepferdchen kann mit einem Auge nach vorn und mit dem anderen nach hinten schauen."},
        en: {"name": "Seahorse", "size": "as small as your hand", "food": "tiny shrimp", "home": "sea grass and corals", "story": "How sweet, a seahorse! Its head looks like a little horse, but it is a fish! It swims upright and very, very slowly. So the current does not carry it away, it holds on to a plant with its curly tail. And now something special: with seahorses, the dad has the babies. He carries them in a pouch on his tummy until they are big enough.", "wow": "A seahorse can look forward with one eye and backward with the other."} },
    "crab": { img: "crab",
        de: {"name": "Krabbe", "size": "die meisten kleiner als ein Teller", "food": "fast alles, was sie findet", "home": "Meeresboden und Strand", "story": "Klack, klack, da kommt eine Krabbe! Schau mal, wie sie läuft: nicht nach vorn, sondern seitwärts! Sie hat zehn Beine, und die zwei vorderen sind Scheren. Damit kann sie kneifen und ihr Essen festhalten. Ihr harter Panzer schützt sie wie eine Ritterrüstung. Aber der Panzer wächst nicht mit. Wenn er zu klein wird, schlüpft die Krabbe einfach heraus und bekommt einen neuen.", "wow": "Die Augen der Krabbe sitzen auf kleinen Stielen. Kannst du auch seitwärts laufen wie eine Krabbe?"},
        en: {"name": "Crab", "size": "most of them smaller than a plate", "food": "almost anything it finds", "home": "sea floor and beach", "story": "Click, clack, a crab is on its way! Look how it walks: not forward, but sideways! It has ten legs, and the two in front are claws. With them it can pinch and hold its food. Its hard shell protects it like a suit of armour. But the shell does not grow. When it gets too small, the crab simply slips out and gets a new one.", "wow": "The crab has its eyes on little stalks. Can you walk sideways like a crab too?"} },
    "fish-small": { img: "fish-small",
        de: {"name": "Kleiner Fisch", "size": "eine kleine Zahlung", "food": "", "home": "das Bitcoin-Netz", "story": "Dieser kleine Fisch ist etwas ganz Besonderes: Er ist eine Bitcoin-Zahlung. Bitcoin ist Geld, das im Internet lebt. Man kann es nicht anfassen, aber man kann es verschicken, überallhin auf der Welt. Immer wenn irgendwo ein Mensch Bitcoin verschickt, kann hier ein neuer Fisch losschwimmen. Jeder Fisch, der durchs Grid zieht, ist eine echte Zahlung, genau jetzt, in diesem Moment. Es gibt aber so viele Zahlungen, dass nicht jede zu einem Fisch wird. Und ein paar Bewohner, wie die Seepferdchen und Clownfische, wohnen einfach hier.", "wow": "Die Fische schwimmen zum leuchtenden Würfel. Dort werden sie aufgeschrieben, damit nichts verloren geht."},
        en: {"name": "Little fish", "size": "a small payment", "food": "", "home": "the Bitcoin network", "story": "This little fish is something very special: it is a Bitcoin payment. Bitcoin is money that lives on the internet. You cannot touch it, but you can send it, anywhere in the world. Every time a person somewhere sends Bitcoin, a new fish can start swimming here. Every fish that swims through the grid is a real payment, right now, in this very moment. But there are so many payments that not every one becomes a fish. And a few residents, like the seahorses and clownfish, simply live here.", "wow": "The fish swim to the glowing cube. There they are written down so nothing gets lost."} },
    "fish-medium": { img: "fish-medium",
        de: {"name": "Großer Fisch", "size": "eine größere Zahlung", "food": "", "home": "das Bitcoin-Netz", "story": "Dieser große, lila Fisch ist auch eine Bitcoin-Zahlung, aber eine größere. Hier gilt eine einfache Regel: Je mehr Bitcoin jemand verschickt, desto größer ist das Tier. Kleine Zahlungen sind kleine Fische. Größere Zahlungen sind große Fische. Und die allergrößten Zahlungen? Das sind die Wale!", "wow": ""},
        en: {"name": "Big fish", "size": "a bigger payment", "food": "", "home": "the Bitcoin network", "story": "This big purple fish is a Bitcoin payment too, but a bigger one. There is a simple rule here: the more Bitcoin someone sends, the bigger the animal. Small payments are little fish. Bigger payments are big fish. And the very biggest payments? Those are the whales!", "wow": ""} },
    "humpback": { img: "whale-humpback",
        de: {"name": "Buckelwal", "size": "so lang wie ein Bus", "food": "winzige Krebse, den Krill", "home": "alle großen Meere", "story": "Psst, hörst du das? Da singt ein Buckelwal. Buckelwale sind berühmt für ihre Lieder. Sie singen stundenlang, und andere Wale können sie noch ganz weit weg hören. Obwohl er so lang ist wie ein Bus, kann der Buckelwal aus dem Wasser springen und mit einem riesigen Platsch wieder hineinfallen. Er frisst winzige Krebse und braucht davon jeden Tag eine ganze Menge. In unserem Meer bedeutet ein Buckelwal: Jemand hat gerade sehr viele Bitcoin verschickt.", "wow": "Buckelwale machen einen Kreis aus Luftblasen um ihr Futter. Das ist wie ein Netz aus Blasen."},
        en: {"name": "Humpback whale", "size": "as long as a bus", "food": "tiny animals called krill", "home": "all the big seas", "story": "Shh, can you hear that? A humpback whale is singing. Humpback whales are famous for their songs. They sing for hours, and other whales can hear them from very far away. Although it is as long as a bus, the humpback can jump out of the water and fall back in with a giant splash. It eats tiny animals called krill and needs a whole lot of them every day. In our sea a humpback whale means: someone has just sent a great many Bitcoin.", "wow": "Humpback whales blow a ring of bubbles around their food. It works like a net made of bubbles."} },
    "sperm": { img: "whale-sperm",
        de: {"name": "Pottwal", "size": "bis etwa 16 Meter lang, länger als ein Bus", "food": "Tintenfische aus der Tiefe", "home": "alle tiefen Meere", "story": "Tief, tiefer, am tiefsten: Das kann der Pottwal. Er hat den größten Kopf und das größte Gehirn von allen Tieren auf der Erde. Er taucht ganz tief hinunter, dorthin, wo es stockdunkel ist. Dort unten jagt er riesige Tintenfische. Dabei kann er über eine Stunde lang die Luft anhalten. In unserem Meer kommt der Pottwal nur, wenn jemand ganz besonders viele Bitcoin verschickt.", "wow": "Pottwale schlafen im Stehen. Sie hängen dann senkrecht im Wasser wie große Säulen."},
        en: {"name": "Sperm whale", "size": "up to about 16 metres, longer than a bus", "food": "squid from the deep", "home": "all the deep seas", "story": "Deep, deeper, deepest: that is the sperm whale. It has the biggest head and the biggest brain of any animal on Earth. It dives far down to where it is pitch dark. Down there it hunts giant squid. It can hold its breath for more than an hour. In our sea the sperm whale only comes when someone sends an especially large amount of Bitcoin.", "wow": "Sperm whales sleep standing up. They hang upright in the water like big pillars."} },
    "megalodon": { img: "whale-shark",
        de: {"name": "Megalodon", "size": "vielleicht so lang wie zwei Busse", "food": "früher: Wale", "home": "ausgestorben, es gibt ihn nicht mehr", "story": "Na, traust du dich? Vor dir schwimmt der Megalodon, der größte Hai, der jemals gelebt hat. Aber keine Sorge: Es gibt ihn schon seit Millionen von Jahren nicht mehr. Er ist ausgestorben, genau wie die Dinosaurier. Wir wissen von ihm, weil Menschen seine Zähne und ein paar Wirbel gefunden haben. Ein einziger Zahn war so groß wie deine ganze Hand! In unserem Meer taucht der Megalodon nur ganz selten auf: nur bei den allergrößten Bitcoin-Zahlungen.", "wow": "Der Name Megalodon bedeutet „großer Zahn“."},
        en: {"name": "Megalodon", "size": "maybe as long as two buses", "food": "long ago: whales", "home": "extinct, it is not around any more", "story": "Feeling brave? Then say hello to the megalodon, the biggest shark that ever lived. But do not worry: it has been gone for millions of years. It is extinct, just like the dinosaurs. We know about it because people found its teeth and a few of its bones from the backbone. A single tooth was as big as your whole hand! In our sea the megalodon appears only very rarely: only for the very biggest Bitcoin payments.", "wow": "The name megalodon means \"big tooth\"."} },
    "seal": { img: "seal",
        de: {"name": "Robbe", "size": "so lang wie ein Erwachsener", "food": "Fische und Tintenfische", "home": "Küsten und kalte Meere", "story": "Wer schaut dich denn da mit großen Kulleraugen an? Eine Robbe! An Land robbt sie auf dem Bauch und sieht ein bisschen tollpatschig aus. Aber im Wasser ist sie eine Künstlerin: Sie dreht sich, taucht und saust wie ein Torpedo. Unter ihrer Haut hat sie eine dicke Fettschicht, die sie warm hält wie eine Winterjacke. Mit ihren langen Barthaaren spürt sie, wo gerade ein Fisch geschwommen ist, sogar im Dunkeln. Robben müssen Luft atmen, aber sie können lange tauchen.", "wow": "Ein Robbenbaby, das seine Mama verloren hat und laut nach ihr ruft, nennt man Heuler."},
        en: {"name": "Seal", "size": "as long as a grown-up", "food": "fish and squid", "home": "coasts and cold seas", "story": "Who is looking at you with big round eyes? A seal! On land it shuffles along on its tummy and looks a bit clumsy. But in the water it is an artist: it spins, dives and zooms like a torpedo. Under its skin it has a thick layer of fat that keeps it warm like a winter coat. With its long whiskers it can feel where a fish has just been swimming, even in the dark. Seals have to breathe air, but they can dive for a long time.", "wow": "Baby seals are called pups, and they call loudly for their mum."} },
    "swordfish": { img: "swordfish",
        de: {"name": "Schwertfisch", "size": "bis 4 Meter lang", "food": "Fische und Tintenfische", "home": "das offene Meer", "story": "Zack! Wie ein Blitz schießt ein Schwertfisch vorbei. Seine Nase ist lang und flach wie ein Schwert. Damit sticht er nicht zu. Er schlägt damit hin und her, mitten in einen Fischschwarm, und sammelt dann die Fische ein. Der Schwertfisch ist einer der schnellsten Schwimmer im ganzen Meer, so schnell wie ein Auto in der Stadt. Er hat sogar eine eingebaute Heizung: Sie wärmt seine Augen, damit er im kalten, dunklen Wasser gut sehen kann.", "wow": "Erwachsene Schwertfische haben keine Zähne und keine Schuppen."},
        en: {"name": "Swordfish", "size": "up to 4 metres long", "food": "fish and squid", "home": "the open sea", "story": "Whoosh! A swordfish shoots past like lightning. Its nose is long and flat like a sword. It does not stab with it. It swings it from side to side, right into a school of fish, and then gathers the fish up. The swordfish is one of the fastest swimmers in the whole sea, as fast as a car in town. It even has a built-in heater: it warms its eyes so it can see well in the cold, dark water.", "wow": "Grown-up swordfish have no teeth and no scales."} },
    "squid": { img: "squid",
        de: {"name": "Riesenkalmar", "size": "so lang wie ein Bus", "food": "Fische und andere Kalmare", "home": "die dunkle Tiefsee", "story": "Ein echtes Geheimnis des Meeres: der Riesenkalmar. Er lebt ganz tief unten im Meer, wo es stockdunkel ist. Darum hat ihn lange Zeit kein Mensch lebendig gesehen. Er hat acht Arme und dazu zwei ganz lange Fangarme. Und er hat die größten Augen von allen Tieren auf der Welt: Jedes ist so groß wie ein Fußball! Damit sieht er auch das allerkleinste bisschen Licht. Sein größter Feind ist der Pottwal.", "wow": "Der Riesenkalmar schwimmt rückwärts: Er stößt Wasser aus wie eine kleine Rakete."},
        en: {"name": "Giant squid", "size": "as long as a bus", "food": "fish and other squid", "home": "the dark deep sea", "story": "A real mystery of the sea: the giant squid. It lives far down in the sea where it is pitch dark. That is why for a long time no person had seen one alive. It has eight arms and two very long catching arms as well. And it has the biggest eyes of any animal in the world: each one is as big as a football! With them it sees even the tiniest bit of light. Its greatest enemy is the sperm whale.", "wow": "The giant squid swims backwards: it pushes out water like a little rocket."} },
    "clownfish": { img: "clownfish",
        de: {"name": "Clownfisch", "size": "so klein wie dein Finger lang ist", "food": "winzige Tierchen und Algen", "home": "in einer Seeanemone im Korallenriff", "story": "Den kennst du vielleicht schon: den Clownfisch! Er ist orange mit weißen Streifen und wohnt an einem ganz besonderen Ort: mitten in einer Seeanemone. Die Anemone hat brennende Fangarme, die anderen Fischen wehtun. Dem Clownfisch aber nicht! Er hat eine Schleimschicht, die ihn schützt. So helfen sich die beiden: Die Anemone beschützt den Clownfisch, und der Clownfisch hält die Anemone sauber und verjagt ihre Feinde. Das nennt man Freundschaft auf Meeresart.", "wow": "Alle Clownfische schlüpfen als Männchen. Der größte in der Gruppe wird später ein Weibchen."},
        en: {"name": "Clownfish", "size": "as small as your finger is long", "food": "tiny creatures and algae", "home": "inside a sea anemone on the coral reef", "story": "You might know this one already: the clownfish! It is orange with white stripes and lives in a very special place: right inside a sea anemone. The anemone has stinging arms that hurt other fish. But not the clownfish! It has a layer of slime that protects it. So the two help each other: the anemone protects the clownfish, and the clownfish keeps the anemone clean and chases its enemies away. That is friendship, sea style.", "wow": "All clownfish hatch as boys. The biggest one in the group later becomes a girl."} },
    "anglerfish": { img: "anglerfish",
        de: {"name": "Anglerfisch", "size": "so groß wie ein Fußball", "food": "alles, was vorbeikommt", "home": "die dunkle Tiefsee", "story": "Huch, wer hat denn da im Dunkeln das Licht angemacht? Der Anglerfisch! Er lebt so tief unten, dass dort nie die Sonne hinkommt. Darum hat er seine eigene Lampe dabei! Sie hängt an einer kleinen Angel über seinem Kopf und leuchtet im Dunkeln. In der Lampe wohnen winzige Bakterien, die das Licht machen. Andere Tiere sind neugierig und schwimmen zum Licht. Und schwupp, hat der Anglerfisch sein Abendessen. Nur die Weibchen haben so eine Laterne.", "wow": "Das Männchen ist winzig klein, viel kleiner als das Weibchen."},
        en: {"name": "Anglerfish", "size": "as big as a football", "food": "anything that comes by", "home": "the dark deep sea", "story": "Oh, who switched on a light in the dark? The anglerfish! It lives so far down that the sun never reaches there. So it carries its own lamp! It hangs on a little fishing rod above its head and glows in the dark. Tiny bacteria live inside the lamp and make the light. Other animals are curious and swim toward the light. And snap, the anglerfish has its dinner. Only the females have such a lantern.", "wow": "The male is tiny, much smaller than the female."} },
    "starfish": { img: "starfish",
        de: {"name": "Seestern", "size": "so groß wie deine Hand", "food": "Muscheln und Schnecken", "home": "Meeresboden, Felsen und Riffe", "story": "Ein Stern, der im Meer wohnt? Den gibt es wirklich: den Seestern. Er hat meistens fünf Arme, aber kein Gehirn und kein Blut. Durch seinen Körper fließt einfach Meerwasser. Unter jedem Arm sitzen Hunderte winziger Füßchen mit Saugnäpfen. Damit wandert er ganz langsam über den Meeresboden. Und jetzt kommt das Beste: Wenn ein Seestern einen Arm verliert, wächst ihm einfach ein neuer nach! An der Spitze von jedem Arm hat er ein kleines Auge.", "wow": "Ein Seestern kann seinen Magen nach außen stülpen, um eine Muschel zu fressen."},
        en: {"name": "Starfish", "size": "as big as your hand", "food": "shellfish and snails", "home": "sea floor, rocks and reefs", "story": "A star that lives in the sea? There really is one: the starfish. It usually has five arms, but no brain and no blood. Sea water simply flows through its body. Under each arm sit hundreds of tiny feet with suckers. With them it walks very slowly across the sea floor. And now the best part: when a starfish loses an arm, a new one simply grows back! At the tip of each arm it has a little eye.", "wow": "A starfish can push its stomach outside its body to eat a shell."} },
    "ribs": { img: "ribs",
        de: {"name": "Walskelett", "size": "so groß wie ein Haus", "food": "", "home": "Meeresboden in der Tiefe", "story": "Siehst du die großen Bögen? Das sind die Knochen eines Wals. Wenn ein sehr alter Wal stirbt, sinkt er langsam auf den Meeresboden. Das ist nicht traurig, denn dort unten beginnt etwas Neues. Der Wal wird zu einem Zuhause für Hunderte von Tieren: Krabben, Würmer, Schnecken und Fische. Viele, viele Jahre lang finden sie hier Futter und Schutz. Forscher nennen das einen Walfall. In unserem Meer ist das Skelett ein großes Tor. Flieg ruhig hindurch!", "wow": "Manche Tiere gibt es nur an Walskeletten und nirgendwo sonst auf der Welt."},
        en: {"name": "Whale skeleton", "size": "as big as a house", "food": "", "home": "the deep sea floor", "story": "Do you see the big arches? They are the bones of a whale. When a very old whale dies, it slowly sinks to the sea floor. That is not sad, because down there something new begins. The whale becomes a home for hundreds of animals: crabs, worms, snails and fish. For many, many years they find food and shelter here. Scientists call this a whale fall. In our sea the skeleton is a great gate. Go on, fly through it!", "wow": "Some animals live only on whale skeletons and nowhere else in the world."} },
    "monolith": { img: "monolith",
        de: {"name": "Satoshis Stein", "size": "so hoch wie ein Baum", "food": "", "home": "nur hier, im Bitcoin-Meer", "story": "Diesen Stein gibt es nur in unserem Meer. Er erzählt eine wahre Geschichte. Vor vielen Jahren, im Jahr 2008, hat jemand Bitcoin erfunden. Er nannte sich Satoshi Nakamoto. Aber bis heute weiß niemand, wer das wirklich ist! Satoshi hat die Regeln für Bitcoin aufgeschrieben, so wie auf diesem Stein, und sie dann allen Menschen geschenkt. Eine wichtige Regel lautet: Es wird niemals mehr als 21 Millionen Bitcoin geben. Niemand kann einfach neue dazumachen. Dann ist Satoshi verschwunden.", "wow": "Die leuchtenden Linien auf dem Stein sehen aus wie die Leitungen in einem Computer."},
        en: {"name": "Satoshi's stone", "size": "as tall as a tree", "food": "", "home": "only here, in the Bitcoin ocean", "story": "This stone exists only in our sea. It tells a true story. Many years ago, in 2008, somebody invented Bitcoin. He called himself Satoshi Nakamoto. But to this day nobody knows who that really is! Satoshi wrote down the rules for Bitcoin, like on this stone, and then gave them to everyone as a gift. One important rule says: there will never be more than 21 million Bitcoin. Nobody can simply make new ones. Then Satoshi disappeared.", "wow": "The glowing lines on the stone look like the wires inside a computer."} },
    "kelp-giant": { img: "kelp-giant",
        de: {"name": "Riesentang", "size": "so hoch wie ein Hochhaus", "food": "Sonnenlicht", "home": "kühle Meere, an Felsen festgewachsen", "story": "Schau mal nach oben, so hoch wächst der Riesentang! Er sieht aus wie eine Pflanze, aber er ist eine Alge. Und was für eine! Riesentang wächst schneller als fast alles andere auf der Welt: an einem einzigen Tag so viel, wie dein Arm lang ist. Viele Tangpflanzen zusammen bilden einen richtigen Wald unter Wasser. In diesem Wald verstecken sich Fische, Krabben und sogar Robben. Tang braucht kein Futter. Er lebt vom Sonnenlicht, genau wie die Bäume an Land.", "wow": "Seeotter wickeln sich zum Schlafen in Tang ein. So treiben sie nachts nicht davon."},
        en: {"name": "Giant kelp", "size": "as tall as a tower block", "food": "sunlight", "home": "cool seas, holding on to rocks", "story": "Look up! That is how tall giant kelp grows. It looks like a plant, but it is an alga. And what an alga! Giant kelp grows faster than almost anything else in the world: in a single day as much as your arm is long. Many kelp plants together make a real forest under water. In this forest fish, crabs and even seals hide. Kelp needs no food. It lives on sunlight, just like the trees on land.", "wow": "Sea otters wrap themselves in kelp to sleep. That way they do not drift away at night."} },
    "kelp-bladder": { img: "kelp-bladder",
        de: {"name": "Blasentang", "size": "so lang wie dein Arm", "food": "Sonnenlicht", "home": "Küsten und Felsen", "story": "Blubb, blubb: Hier wächst Blasentang. Siehst du die kleinen Kugeln an seinen Blättern? Das sind Luftblasen. Sie wirken wie winzige Schwimmflügel: Sie ziehen den Tang nach oben, zum Licht. Denn ohne Licht kann er nicht leben. Wenn das Wasser bei Ebbe weggeht, liegt der Blasentang einfach auf den Steinen und wartet. Kommt das Wasser zurück, richtet er sich wieder auf. Am Strand kannst du ihn manchmal finden. Wenn du auf eine Blase drückst, macht es leise „Plopp“.", "wow": "In unserem Meer leuchten die Blasen wie kleine Laternen. Im echten Meer sind sie braun-grün."},
        en: {"name": "Bladderwrack", "size": "as long as your arm", "food": "sunlight", "home": "coasts and rocks", "story": "Blub, blub: bladderwrack grows here. Do you see the little balls on its leaves? They are air bubbles. They work like tiny armbands: they pull the seaweed up, toward the light. Because without light it cannot live. When the water goes away at low tide, the bladderwrack simply lies on the stones and waits. When the water comes back, it stands up again. Sometimes you can find it on the beach. If you press a bubble, it quietly goes \"pop\".", "wow": "In our sea the bubbles glow like little lanterns. In the real sea they are brown-green."} },
    "kelp-feather": { img: "kelp-feather",
        de: {"name": "Federalge", "size": "so groß wie deine Hand bis so lang wie du", "food": "Sonnenlicht", "home": "warme Meere, auf Sand und Fels", "story": "Ganz zart und fein: die Federalge. Ihre Blätter sehen aus wie Vogelfedern oder wie kleine Farne. Und jetzt kommt etwas Verrücktes: Die ganze Alge besteht aus nur einer einzigen Zelle! Dein Körper hat viele Millionen Zellen, so winzig, dass du sie nicht sehen kannst. Die Federalge hat nur eine, und die ist riesig. Sie kriecht mit Ausläufern über den Meeresboden, ein bisschen so wie Erdbeerpflanzen im Garten.", "wow": "Wenn ein Stück von einer Federalge abbricht, wächst daraus einfach eine neue."},
        en: {"name": "Feather alga", "size": "from as big as your hand to as long as you", "food": "sunlight", "home": "warm seas, on sand and rock", "story": "Soft and delicate: the feather alga. Its leaves look like bird feathers or like little ferns. And now something crazy: the whole alga is made of just one single cell! Your body has many millions of cells, so tiny that you cannot see them. The feather alga has only one, and it is huge. It creeps across the sea floor with runners, a bit like strawberry plants in the garden.", "wow": "When a piece of a feather alga breaks off, a new one simply grows from it."} },
    "coral": { img: "coral",
        de: {"name": "Korallen", "size": "die Tierchen meist winzig, das Riff riesengroß", "food": "winzige Tierchen und Sonnenlicht", "home": "warmes, flaches, klares Wasser", "story": "Jetzt ein kleines Rätsel: die Korallen. Sie sehen aus wie bunte Pflanzen oder Steine. Aber sie sind Tiere! Eine Koralle besteht aus Tausenden winziger Tierchen, die Polypen heißen. Jedes baut sich ein kleines Haus aus Kalk. Haus an Haus, viele hundert Jahre lang: So entsteht ein Riff, eine ganze Stadt unter Wasser. In so einer Stadt wohnen mehr verschiedene Tiere als fast überall sonst im Meer. In den Korallen leben winzige Algen. Sie machen aus Sonnenlicht Futter und teilen es mit der Koralle.", "wow": "Das größte Korallenriff der Welt ist so groß, dass man es aus dem Weltall sehen kann."},
        en: {"name": "Corals", "size": "the little animals mostly tiny, the reef enormous", "food": "tiny creatures and sunlight", "home": "warm, shallow, clear water", "story": "Time for a little riddle: the corals. They look like colourful plants or stones. But they are animals! A coral is made of thousands of tiny creatures called polyps. Each one builds itself a little house of limestone. House next to house, for many hundreds of years: that is how a reef grows, a whole city under water. More different animals live in such a city than almost anywhere else in the sea. Tiny algae live inside the corals. They make food from sunlight and share it with the coral.", "wow": "The biggest coral reef in the world is so big that you can see it from space."} },
    "block": { img: "card-block",
        de: {"name": "Der Block", "size": "eine Schatzkiste voller Zahlungen", "food": "", "home": "die Blockchain", "story": "Der leuchtende Würfel ist ein Bitcoin-Block. Stell ihn dir vor wie eine Schatzkiste. Alle Fische, also alle Zahlungen, werden dort hineingepackt. Ungefähr alle zehn Minuten ist eine Kiste voll. Dann wird sie für immer verschlossen, und niemand kann mehr etwas daran ändern. Danach kommt gleich die nächste Kiste. Alle Kisten hängen aneinander wie eine lange Kette. Diese Kette nennt man Blockchain.", "wow": "Bis heute sind schon fast eine Million Kisten voll geworden. Die erste war im Jahr 2009 fertig."},
        en: {"name": "The block", "size": "a treasure chest full of payments", "food": "", "home": "the blockchain", "story": "The glowing cube is a Bitcoin block. Think of it as a treasure chest. All the fish, that is all the payments, are packed into it. About every ten minutes a chest is full. Then it is locked forever, and nobody can change anything in it. Right after that the next chest comes. All the chests hang together like a long chain. That chain is called the blockchain.", "wow": "So far almost a million chests have been filled. The first one was finished in the year 2009."} },
    "hud-block": { img: "card-height",
        de: {"name": "Block-Nummer", "size": "", "food": "", "home": "", "story": "Diese Zahl zeigt, wie viele Schatzkisten es schon gibt. Jede Schatzkiste ist ein Block voller Zahlungen. Die allererste Kiste hatte die Nummer null, das war im Januar 2009. Seitdem kommt ungefähr alle zehn Minuten eine neue dazu, Tag und Nacht, ohne Pause. Schau genau hin: Wenn die Zahl um eins größer wird, ist gerade eine neue Kiste fertig geworden.", "wow": ""},
        en: {"name": "Block number", "size": "", "food": "", "home": "", "story": "This number shows how many treasure chests there are already. Every treasure chest is a block full of payments. The very first chest had the number zero, that was in January 2009. Since then a new one has been added about every ten minutes, day and night, without a break. Watch closely: when the number goes up by one, a new chest has just been finished.", "wow": ""} },
    "hud-halving": { img: "card-halving",
        de: {"name": "Halving", "size": "", "food": "", "home": "", "story": "Wer eine Schatzkiste fertig macht, bekommt zur Belohnung neue Bitcoin. Diese Leute heißen Miner. Aber die Belohnung bleibt nicht immer gleich: Ungefähr alle vier Jahre wird sie halbiert. Das nennt man Halving. Am Anfang gab es 50 Bitcoin für jede Kiste, dann 25, dann immer weniger. Die Zahl hier zählt herunter, wie viele Kisten es noch bis zum nächsten Halbieren sind.", "wow": "Weil die Belohnung immer kleiner wird, kann es nie mehr als 21 Millionen Bitcoin geben."},
        en: {"name": "Halving", "size": "", "food": "", "home": "", "story": "Whoever finishes a treasure chest gets new Bitcoin as a reward. These people are called miners. But the reward does not stay the same: about every four years it is cut in half. That is called the halving. At the start there were 50 Bitcoin for every chest, then 25, then less and less. The number here counts down how many chests are left until the next halving.", "wow": "Because the reward keeps getting smaller, there can never be more than 21 million Bitcoin."} },
    "hud-last": { img: "card-last",
        de: {"name": "Letzter Block", "size": "", "food": "", "home": "", "story": "Hier siehst du, wie lange die letzte Schatzkiste schon her ist. Im Durchschnitt dauert es zehn Minuten, bis die nächste fertig wird. Aber das ist wie beim Würfeln: Manchmal geht es ganz schnell, und manchmal dauert es viel länger. Niemand weiß vorher, wann es so weit ist. Wenn die Zeit wieder bei null anfängt, ist gerade ein neuer Block gekommen.", "wow": ""},
        en: {"name": "Last block", "size": "", "food": "", "home": "", "story": "Here you can see how long ago the last treasure chest was finished. On average it takes ten minutes until the next one is done. But it is like rolling dice: sometimes it goes very fast, and sometimes it takes much longer. Nobody knows beforehand when it will happen. When the time starts again at zero, a new block has just arrived.", "wow": ""} },
    "hud-difficulty": { img: "card-difficulty",
        de: {"name": "Schwierigkeit", "size": "", "food": "", "home": "", "story": "Um eine Schatzkiste zu verschließen, müssen die Computer der Miner ein Rätsel lösen. Sie raten so lange, bis einer die richtige Zahl findet. Wenn viele Computer mitraten, wäre das Rätsel zu schnell gelöst. Darum passt sich Bitcoin ganz von allein an: Ungefähr alle zwei Wochen wird das Rätsel schwerer oder leichter gemacht. So dauert es immer wieder ungefähr zehn Minuten.", "wow": "Niemand stellt die Schwierigkeit ein. Bitcoin rechnet sie selbst aus."},
        en: {"name": "Difficulty", "size": "", "food": "", "home": "", "story": "To lock a treasure chest, the miners' computers have to solve a puzzle. They keep guessing until one of them finds the right number. If many computers guess along, the puzzle would be solved too quickly. So Bitcoin adjusts itself all on its own: about every two weeks the puzzle is made harder or easier. That way it always takes about ten minutes again.", "wow": "Nobody sets the difficulty. Bitcoin works it out by itself."} },
    "hud-price": { img: "card-price",
        de: {"name": "Preis", "size": "", "food": "", "home": "", "story": "Diese Zahl zeigt, wie viele Dollar ein einziger Bitcoin gerade kostet. Der Preis ändert sich die ganze Zeit, jede Sekunde ein bisschen. Wenn viele Menschen Bitcoin haben möchten, steigt er. Wenn viele ihre Bitcoin verkaufen, fällt er. Das ist wie auf einem Markt. Man muss aber keinen ganzen Bitcoin kaufen. Man kann auch ein winzig kleines Stück davon haben.", "wow": "Eine der allerersten Sachen, die jemand mit Bitcoin gekauft hat, waren zwei Pizzas. Sie kosteten 10.000 Bitcoin."},
        en: {"name": "Price", "size": "", "food": "", "home": "", "story": "This number shows how many dollars one single Bitcoin costs right now. The price changes all the time, a little bit every second. When many people want to have Bitcoin, it goes up. When many sell their Bitcoin, it goes down. It is like a market. But you do not have to buy a whole Bitcoin. You can also have a tiny little piece of one.", "wow": "One of the very first things anyone bought with Bitcoin was two pizzas. They cost 10,000 Bitcoin."} },
    "hud-hash": { img: "card-hash",
        de: {"name": "Hashrate", "size": "", "food": "", "home": "", "story": "Erinnerst du dich an das Rätsel, das die Computer lösen müssen? Die Hashrate zeigt, wie oft alle Computer auf der ganzen Welt zusammen in einer Sekunde raten. Diese Zahl ist riesig, viel größer als alle Sandkörner an einem Strand. Je mehr Computer mitraten, desto sicherer ist Bitcoin. Denn wer schummeln wollte, müsste schneller raten als alle anderen zusammen. Und das schafft niemand.", "wow": "Die Abkürzung EH bedeutet: eine Eins mit achtzehn Nullen."},
        en: {"name": "Hash rate", "size": "", "food": "", "home": "", "story": "Do you remember the puzzle the computers have to solve? The hash rate shows how many times all the computers in the whole world together guess in one second. This number is enormous, much bigger than all the grains of sand on a beach. The more computers guess along, the safer Bitcoin is. Because anyone who wanted to cheat would have to guess faster than all the others together. And nobody can do that.", "wow": "The letters EH mean: a one with eighteen zeros."} },
    "hud-chain": { img: "card-chain",
        de: {"name": "Größe der Blockchain", "size": "", "food": "", "home": "", "story": "Alle Schatzkisten zusammen bilden eine lange Kette, die Blockchain. Darin steht jede Zahlung, die es jemals gab, von der allerersten bis heute. Diese Zahl zeigt, wie viel Platz das ganze Buch auf einem Computer braucht. Es ist ungefähr so viel wie viele hundert Filme. Und jetzt kommt das Besondere: Jeder Mensch auf der Welt darf sich dieses Buch herunterladen und selbst nachprüfen, ob alles stimmt.", "wow": "Zehntausende Computer auf der ganzen Welt haben eine eigene Kopie von diesem Buch."},
        en: {"name": "Size of the blockchain", "size": "", "food": "", "home": "", "story": "All the treasure chests together make one long chain, the blockchain. In it is every payment there ever was, from the very first until today. This number shows how much space the whole book needs on a computer. It is about as much as many hundreds of films. And now the special part: every person in the world may download this book and check for themselves that everything is right.", "wow": "Tens of thousands of computers all over the world have their own copy of this book."} },
    "hud-mempool": { img: "card-mempool",
        de: {"name": "Mempool", "size": "", "food": "", "home": "", "story": "Der Mempool ist das Wartezimmer von Bitcoin. Hier warten alle Zahlungen, die schon abgeschickt sind, aber noch in keiner Schatzkiste liegen. Die Zahl zeigt, wie viele gerade warten. Das sind die Fische, die du schwimmen siehst! In eine Kiste passen nur ein paar tausend Zahlungen. Wenn sehr viele warten, müssen manche etwas Geduld haben und auf die nächste Kiste warten.", "wow": "Oben in der Mitte steht, ob im Wartezimmer gerade viel los ist oder wenig."},
        en: {"name": "Mempool", "size": "", "food": "", "home": "", "story": "The mempool is Bitcoin's waiting room. Here wait all the payments that have been sent but are not yet in a treasure chest. The number shows how many are waiting right now. Those are the fish you see swimming! Only a few thousand payments fit into one chest. When very many are waiting, some need a little patience and have to wait for the next chest.", "wow": "At the top in the middle you can see whether the waiting room is busy or quiet."} },
    "hud-fee": { img: "card-fee",
        de: {"name": "Gebühr", "size": "", "food": "", "home": "", "story": "Wer eine Zahlung abschickt, legt eine kleine Gebühr dazu. Das ist wie ein Trinkgeld für die Miner, die die Schatzkisten packen. Wer mehr Trinkgeld gibt, kommt schneller in eine Kiste. Wer wenig gibt, muss vielleicht länger warten. Die Gebühr wird in Sats gezählt. Ein Sat ist das kleinste Stück von einem Bitcoin, so wie ein Cent beim Euro, nur noch viel kleiner.", "wow": "Ein Bitcoin besteht aus 100 Millionen Sats. Der Name kommt von Satoshi."},
        en: {"name": "Fee", "size": "", "food": "", "home": "", "story": "Whoever sends a payment adds a small fee. It is like a tip for the miners who pack the treasure chests. Whoever gives a bigger tip gets into a chest faster. Whoever gives little may have to wait longer. The fee is counted in sats. A sat is the smallest piece of a Bitcoin, like a cent for the dollar, only much smaller still.", "wow": "One Bitcoin is made of 100 million sats. The name comes from Satoshi."} },
    "hud-ln": { img: "card-ln",
        de: {"name": "Lightning", "size": "", "food": "", "home": "", "story": "Lightning heißt Blitz. Das ist ein zweiter, sehr schneller Weg für Bitcoin. Stell dir vor, du und dein Freund schreibt auf einen Zettel, wer wem wie viel gibt. Erst ganz am Ende tragt ihr das Ergebnis in das große Buch ein. So gehen kleine Zahlungen blitzschnell und kosten fast nichts, zum Beispiel für ein Eis.", "wow": "Eine Lightning-Zahlung ist meistens in einer Sekunde da."},
        en: {"name": "Lightning", "size": "", "food": "", "home": "", "story": "Lightning is a second, very fast way for Bitcoin. Imagine you and your friend write on a slip of paper who gives how much to whom. Only at the very end do you put the result into the big book. That way small payments go as fast as lightning and cost almost nothing, for an ice cream for example.", "wow": "A Lightning payment usually arrives in about a second."} },
    "satoshi": { img: 'monolith', secret: true,
        de: {"name": "Satoshis Botschaft", "size": "", "food": "", "home": "", "story": "Hallo. Ich bin Satoshi. Im Jahr 2008 habe ich eine Idee aufgeschrieben, auf nur neun Seiten. Ich erzähle sie dir. Ich wollte Geld erfinden, das man direkt von einem Menschen zum anderen schicken kann, überall auf der Welt. Ohne dass eine Bank dazwischen steht und aufpasst. Aber es gab ein Problem. Ein Bild auf dem Computer kann man einfach kopieren. Geld darf man nicht kopieren können, sonst würde jeder schummeln. Meine Lösung war ein großes Buch, das alle gemeinsam führen. Jede Zahlung wird dort hineingeschrieben, und jeder darf mitlesen. Die Seiten in diesem Buch heißen Blöcke. Jede neue Seite wird fest an die Seite davor gekettet. Darum heißt es Blockchain. Wer eine neue Seite anhängen will, muss mit seinem Computer ein schweres Rätsel lösen. Das kostet Mühe. Und wer später heimlich etwas ändern wollte, müsste alle Rätsel noch einmal lösen, schneller als alle anderen zusammen. Das schafft niemand. Darum brauchst du niemandem blind zu vertrauen. Du kannst alles selbst nachprüfen. Das ist Bitcoin. Ich habe es allen Menschen geschenkt. Pass gut darauf auf.", "wow": "Das ist das Bitcoin-Whitepaper, für Kinder nacherzählt. Das echte hat neun Seiten und ist vom 31. Oktober 2008."},
        en: {"name": "Satoshi's message", "size": "", "food": "", "home": "", "story": "Hello. I am Satoshi. In the year 2008 I wrote down an idea, on just nine pages. Let me tell it to you. I wanted to invent money that you can send straight from one person to another, anywhere in the world. Without a bank standing in between and watching. But there was a problem. A picture on a computer can simply be copied. Money must not be copyable, or everyone would cheat. My answer was one big book that everybody keeps together. Every payment is written into it, and everyone may read along. The pages in this book are called blocks. Every new page is chained firmly to the page before. That is why it is called the blockchain. Whoever wants to add a new page has to solve a hard puzzle with their computer. That takes effort. And anyone who later wanted to secretly change something would have to solve all the puzzles again, faster than everyone else together. Nobody can do that. So you do not have to trust anyone blindly. You can check everything yourself. That is Bitcoin. I gave it to everyone as a gift. Take good care of it.", "wow": "This is the Bitcoin whitepaper, retold for children. The real one has nine pages and is dated 31 October 2008."} },
};

// Every entry is recorded in German and English by one warm storyteller voice (assets/voice/<id>-<lang>.mp3).
// Besides the entries: the coral of a block (js/garden.js) and the riddles (js/quiz.js, "q-<id>").
const recorded = (id) => !!ENTRIES[id] || id === 'reef' || id.startsWith('q-');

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
/** The painted picture of an entry */
export function picture(id) { return `assets/${ENTRIES[id].img}.webp`; }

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
    if (muted || !recorded(id)) return false;
    player = new Audio(new URL(`../assets/voice/${id}-${lang()}.mp3`, import.meta.url).href);
    const mine = player;
    onNarration(true);
    mine.addEventListener('ended', () => { if (player === mine) { player = null; onNarration(false); } });
    player.play().catch(() => { if (player === mine) { player = null; onNarration(false); } });
    return true;
}

/** Only the voice, without a card (the riddles, js/quiz.js) */
export function readAloud(id) { return speak(id, false); }

/** Met in passing: remember it and return its name (for a small caption). */
export function meet(id) { mark(id); return label(id); }

/** Tapped: open its card and, if recorded, read it aloud. */
const RESIDENTS = new Set(['seahorse', 'crab', 'clownfish', 'starfish']);

// Written beside the story, where the recording leaves something open. Sources: Schorr et al. 2014 (dive of 2,992 m), Nilsson et al. 2012 (eyes)
const MORE = {
    sperm: ['Noch tiefer taucht der Cuvier-Schnabelwal: fast 3.000 Meter.', 'Cuvier’s beaked whale dives deeper still: almost 3,000 metres.'],
    squid: ['Genauso große Augen hat nur noch der Koloss-Kalmar.', 'Only the colossal squid has eyes just as big.']
};

// What this animal has to do with Bitcoin: the real payment behind it, or that it lives here. Shown, not read aloud.
function payNote(id, paid) {
    const de = document.documentElement.lang === 'de';
    const more = MORE[id] ? ` ${MORE[id][de ? 0 : 1]}` : '';
    const loc = de ? 'de-DE' : 'en-US';
    const f = (btc) => Number(btc).toLocaleString(loc, { maximumFractionDigits: btc >= 1 ? 2 : btc >= 0.01 ? 3 : 5 });
    if (RESIDENTS.has(id)) return de ? 'Dieses Tier wohnt hier im Meer. Es ist keine Zahlung.' : 'This animal lives here in the sea. It is not a payment.';
    if (id === 'hud-halving') return de ? 'Ein Block dauert ungefähr 10 Minuten. 1.000 Blöcke dauern also etwa eine Woche.' : 'One block takes about 10 minutes. So 1,000 blocks take about a week.';
    if (id === 'hud-difficulty') return de ? 'Die Prozentzahl ist die erwartete Änderung, die Zeit bis dahin ist geschätzt.' : 'The percentage is the expected change; the time until then is an estimate.';
    if (id === 'hud-block') return de ? 'Gezählt wird ab null, darum gibt es immer eine Kiste mehr, als hier steht. Ganz selten werden zwei Kisten fast gleichzeitig fertig. Dann zählt nur eine davon, und die Zahlungen aus der anderen kommen in eine der nächsten Kisten.' : 'Counting starts at zero, so there is always one chest more than it says here. Very rarely two chests are finished at almost the same time. Then only one of them counts, and the payments from the other one go into one of the next chests.';
    if (id === 'hud-last') return de ? 'Länger als eine Stunde dauert es ungefähr alle drei Tage einmal.' : 'It takes longer than an hour about once every three days.';
    if (id === 'hud-hash') return de ? 'Die Zahl vor EH/s sagt, wie viele von diesen Riesenzahlen es in jeder Sekunde sind.' : 'The number in front of EH/s says how many of these giant numbers there are every second.';
    if (id === 'hud-ln') return de ? 'Die Zahl zeigt, wie viele Bitcoin für diesen schnellen Weg bereitliegen.' : 'The number shows how many Bitcoin are set aside for this fast way.';
    if (id === 'hud-fee') return de ? 'Der Dollarbetrag gilt für eine typische Zahlung von etwa 140 vB, beim aktuellen Preis.' : 'The dollar amount is for a typical payment of about 140 vB, at the current price.';
    if (id === 'hud-chain') return de ? 'Diese Zahl ist geschätzt, nicht gemessen: Sie wird aus der Blockhöhe ausgerechnet.' : 'This number is an estimate, not a measurement: it is worked out from the block height.';
    if (id === 'jelly') return de ? 'Quallen zeigen, wie voll das Wartezimmer ist: Je mehr Zahlungen warten, desto mehr Quallen schweben hier.' : 'Jellyfish show how full the waiting room is: the more payments wait, the more jellyfish drift here.';
    const band = bandOf(id);
    if (!band) return '';
    const [lo, hi] = band;
    const range = hi == null ? (de ? `ab ${f(lo)} Bitcoin` : `from ${f(lo)} Bitcoin`)
        : lo === 0 ? (de ? `unter ${f(hi)} Bitcoin` : `below ${f(hi)} Bitcoin`)
        : (de ? `von ${f(lo)} bis ${f(hi)} Bitcoin` : `from ${f(lo)} to ${f(hi)} Bitcoin`);
    const kind = de ? `Dieses Tier steht hier für Zahlungen ${range}.` : `This animal stands for payments ${range}.`;
    // The medium fish is where children ask "can it still be stopped?": only a block settles it
    if (!(paid > 0)) return id === 'fish-medium' ? `${kind} ${de ? 'Angekommen ist eine Zahlung erst, wenn sie in einem Block steht.' : 'A payment has only arrived once it is in a block.'}` : kind + more;
    const live = de ? `Echte Zahlung: Gerade eben hat jemand ${f(paid / SATS_PER_BTC)} Bitcoin verschickt.` : `A real payment: someone just sent ${f(paid / SATS_PER_BTC)} Bitcoin.`;
    return `${live} ${kind}${more}`;
}

export function tell(id, { muted = false, paid = null } = {}) {
    const e = entry(id);
    if (!e) return;
    mark(id);
    showCard({
        name: e.name, voice: true,
        pic: `<img src="${picture(id)}" alt="">`,
        facts: ['size', 'food', 'home'].map((k) => [labels[k], e[k]]),
        story: e.story, wow: e.wow, pay: payNote(id, paid)
    });
    readCard(id, muted);
}

/** Read the open card aloud (made with voice: true), unless muted; its round button works either way. */
export function readCard(id, muted) {
    // The round button reads the card again (or stops the reading)
    const playBtn = card.querySelector('.story-play');
    const sync = () => { playBtn.textContent = player && !player.paused ? '❚❚' : '▶'; };
    const start = () => { if (speak(id, false)) { player.addEventListener('ended', sync); player.addEventListener('pause', sync); player.addEventListener('playing', sync); } sync(); };
    playBtn.addEventListener('click', () => { if (player && !player.paused) { hush(); sync(); } else start(); });
    if (!muted) start();
}

/** One card on top of the sea. facts: [label, value], empty values are left out; extra: markup below the texts. */
export function showCard({ name, pic, facts = [], story, wow = '', pay = '', extra = '', voice = false }) {
    hush();
    card?.remove();
    const shown = facts.filter(([, v]) => v);
    card = document.createElement('div');
    card.className = 'story-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', name);
    card.innerHTML = `
        <button type="button" class="story-close" aria-label="${t('Close')}">×</button>
        ${voice ? `<button type="button" class="story-play" aria-label="${t('Read aloud')}">▶</button>` : ''}
        <div class="story-pic">${pic}</div>
        <div class="story-body">
            <h2>${name}</h2>
            ${shown.length ? `<div class="story-facts">${shown.map(([k, v]) => `<div class="story-fact"><span>${k}</span><b>${v}</b></div>`).join('')}</div>` : ''}
            <p class="story-text">${story}</p>
            ${wow ? `<p class="story-wow"><span>${labels.wow}</span> ${wow}</p>` : ''}
            ${pay ? `<p class="story-pay">${pay}</p>` : ''}
            ${extra}
        </div>`;
    document.body.appendChild(card);
    document.body.classList.add('story-open');
    takeFocus(card.querySelector('.story-close'));
    card.querySelector('.story-close').addEventListener('click', closeCard);
    return card;
}

export function closeCard() { hush(); if (!card) return; card.remove(); card = null; document.body.classList.remove('story-open'); giveFocusBack(); }

// Keyboard: whoever opened a card or the book with the keys lands on its close button and returns to where they were.
// Mouse and touch keep the focus where it is, so Space goes on steering the manta.
let cameFrom = null;
function takeFocus(el) {
    const from = document.activeElement;
    if (!from || from === document.body || !from.matches(':focus-visible')) return;
    cameFrom = from;
    el.focus({ preventScroll: true });
}
function giveFocusBack() { if (cameFrom?.isConnected) cameFrom.focus({ preventScroll: true }); cameFrom = null; }
export function cardOpen() { return !!card; }

/** The animal book: a picture for everything met so far, a shadow for everything still to find. */
export function setWords(words) { labels = words; }

const RARE = new Set(['humpback', 'sperm', 'megalodon']);
let bookDone = false;

// The book in chapters: animals, plants and places, and what the numbers mean
const PLACES = new Set(['ribs', 'monolith', 'kelp-giant', 'kelp-bladder', 'kelp-feather', 'satoshi']);
const CHAPTERS = [
    ['Animals', 'Tiere', (id) => !PLACES.has(id) && id !== 'block' && !id.startsWith('hud-')],
    ['Plants and places', 'Pflanzen und Orte', (id) => PLACES.has(id)],
    ['Bitcoin', 'Bitcoin', (id) => id === 'block' || id.startsWith('hud-')]
];

/** sections: more chapters below, each ({ onOpen, onFound }) => { el, remove } (js/quiz.js, js/garden.js) */
export function mountBook({ title, hint, sections = [] }) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'book-btn';
    btn.setAttribute('aria-label', title);
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C6.5 4.3 9.5 4.3 12 6c2.500-1.700 5.500-1.700 8-.500V18c-2.500-1.200-5.500-1.200-8 .500-2.500-1.700-5.500-1.700-8-.500V5.500z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 6v12.500" stroke="currentColor" stroke-width="1.600"/></svg><span class="book-count"></span>';
    const panel = document.createElement('div');
    panel.className = 'book-panel hidden';
    panel.innerHTML = `<div class="book-head"><span class="book-title">${title}</span><button type="button" class="book-close" aria-label="${t('Close')}">×</button></div><div class="book-chapters"></div><p class="book-hint">${hint}</p>`;
    document.body.append(btn, panel);
    const grid = panel.querySelector('.book-chapters');
    const more = sections.map((make) => make({ onOpen: () => panel.classList.add('hidden'), onFound: (fn) => listeners.add(fn) }));
    grid.before(...more.map((m) => m.el));
    const render = () => {
        const tile = (id) => {
            const e = ENTRIES[id], on = found.has(id);
            if (e.secret && !on) return '';                       // a surprise stays a surprise
            const pic = `<img src="${picture(id)}" alt="" loading="lazy">`;
            // The big whales only come with huge real payments: say so, or a child waits without knowing why
            const rare = !on && RARE.has(id) ? `<small>${document.documentElement.lang === 'de' ? 'kommt nur bei riesigen Zahlungen' : 'only comes with huge payments'}</small>` : '';
            return `<button type="button" class="book-item${on ? ' on' : ''}" data-id="${id}">${pic}<span>${on ? label(id) : '?'}</span>${rare}</button>`;
        };
        grid.innerHTML = CHAPTERS.map(([en, de, belongs]) => {
            const ids = Object.keys(ENTRIES).filter(belongs), all = ids.filter((id) => !ENTRIES[id].secret);
            return `<section class="book-section"><h3>${lang() === 'de' ? de : en} <span>${all.filter((id) => found.has(id)).length}/${all.length}</span></h3><div class="book-grid">${ids.map(tile).join('')}</div></section>`;
        }).join('');
        const open = Object.keys(ENTRIES).filter((id) => !ENTRIES[id].secret);
        const have = open.filter((id) => found.has(id)).length;
        btn.querySelector('.book-count').textContent = `${have}/${open.length}`;
        btn.setAttribute('aria-label', `${title} ${have}/${open.length}`);
        // A full book is a little party: gold button, a word of praise in the title
        const done = have === open.length;
        btn.classList.toggle('complete', done);
        if (done && !bookDone) { bookDone = true; window.dispatchEvent(new CustomEvent('sg:game', { detail: { book: 1 } })); }
        panel.querySelector('.book-title').textContent = done ? `${title} · ${document.documentElement.lang === 'de' ? 'alle gefunden!' : 'all found!'} ★` : title;
    };
    render();
    listeners.add(() => { render(); btn.classList.remove('new'); void btn.offsetWidth; btn.classList.add('new'); });
    const shut = () => { if (panel.classList.contains('hidden')) return; panel.classList.add('hidden'); giveFocusBack(); };
    btn.addEventListener('click', () => {
        if (!panel.classList.contains('hidden')) { shut(); return; }
        render();
        panel.classList.remove('hidden');
        takeFocus(panel.querySelector('.book-close'));
    });
    panel.querySelector('.book-close').addEventListener('click', shut);
    // Esc puts away what lies on top: first the card, then the book
    const onKey = (ev) => { if (ev.key === 'Escape') { if (card) closeCard(); else shut(); } };
    document.addEventListener('keydown', onKey);
    grid.addEventListener('click', (ev) => {
        const item = ev.target.closest('.book-item.on');
        if (item) { panel.classList.add('hidden'); tell(item.dataset.id); }
    });
    return { remove() { document.removeEventListener('keydown', onKey); more.forEach((m) => m.remove()); btn.remove(); panel.remove(); closeCard(); } };
}
