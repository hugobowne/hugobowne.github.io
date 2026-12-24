/* Who walks up the road, and what has gone wrong. [hardness, words]. 1 is easy, 2 takes a while, 3 takes real listening. */
window.TROUBLES = [
  [1, "I can't find my invoice."], [1, "Which day do you collect the glass?"], [1, "I typed my own name wrong."],
  [1, "How do I turn the voice off?"], [1, "The little light is orange. Is orange bad?"], [1, "I want paper bills again. I like paper."],
  [1, "Do you deliver to an island?"], [1, "I ordered two. I meant one."], [1, "Where do I put the new address?"],
  [1, "Is it safe to unplug it overnight?"], [1, "My password is my dog, and the dog has changed."], [1, "Can I still change the colour?"],
  [1, "The manual is in Finnish."], [1, "What time do you close?"], [1, "It says I'm twelve. I'm sixty-one."],
  [1, "How do I say thank you to the driver?"], [1, "Is the blue one the same as the old blue one?"], [1, "I pressed something and it all went sideways."],
  [1, "Can I pay on Friday instead?"], [1, "It keeps calling me Mr. Dear Customer."], [1, "I lost the tiny key."],
  [1, "Can two people share one ticket?"], [1, "My receipt got rained on."], [1, "How long is a business day?"],
  [1, "The box was empty, but a very nice box."], [1, "Does it work without the lid?"],
  [2, "You charged me twice in March."], [2, "The code goes to a phone I don't have any more."], [2, "It stops at 99 percent. Since Sunday."],
  [2, "My order arrived at my old flat. Someone there is wearing it."], [2, "It thinks I live in the sea."], [2, "The refund came, then it left again."],
  [2, "It works, but only when nobody is looking."], [2, "I cancelled in spring and I'm still paying."], [2, "My train was cancelled and so was my refund."],
  [2, "The photos went, all but one."], [2, "Two of us have the same account number."], [2, "The fridge has been warm for four days."],
  [2, "You've sent me somebody else's glasses."], [2, "The part you sent is for the left. I need the right."], [2, "It says my payment failed. The bank says it didn't."],
  [2, "I've been told to restart it eleven times."], [2, "It won't let me spell my name with an accent."], [2, "The lift has been broken since May. I'm on six."],
  [2, "The app says delivered. The porch says no."], [2, "My meter reads backwards."], [2, "I was promised a call on Tuesday. Which Tuesday?"],
  [2, "My ticket is for tomorrow and the site says yesterday."], [2, "I'm locked out and my bag is inside."], [2, "It bills me for a second house. I'd love a second house."],
  [2, "The wedding is on Saturday and the dress is in Leeds."], [2, "Someone has changed the name on my account."], [2, "My hearing aid only plays the radio."],
  [2, "It keeps sending me to a page that sends me here."], [2, "My daughter bought four hundred gems."], [2, "The warranty ended the day before it broke."],
  [3, "The heating is off and the baby is cold."], [3, "My dad died in March. How do I close his account?"], [3, "The pump alarm won't stop. Is it dangerous?"],
  [3, "I can't pay this month. I don't know who to tell."], [3, "It says I'm deceased. I'd like that changed."], [3, "I left him. He can still see where my phone is."],
  [3, "Her voicemail greeting was on that number. Can I have it back?"], [3, "The insulin came warm."], [3, "I signed something and I don't think I understood it."],
  [3, "My visa runs out Thursday and your office says Friday."], [3, "I'm eighty-four. My grandson used to do this for me."], [3, "They've cut the power and my mother is on oxygen."],
  [3, "I was refused, and nobody can tell me why."], [3, "All my savings went to someone who said they were you."], [3, "I need the letter from when I was born."],
  [3, "The brakes felt soft on the way here."], [3, "I've explained this to nine people."], [3, "My son's medicine is stuck at the border."],
  [3, "You've sold my house. I'm still in it."], [3, "I think it's my fault. Can you check?"]
];
window.NAMES = { // the bearded and the shawled get names that suit them; everyone else may have either
  m: "Tomasz,Walter,Joaquin,Samir,Bram,Callum,Dov,Lars,Hector,Kofi,Stan,Tariq,Ravi,Pavel,Otto,Desmond,Niko,Farid,Moses,Oscar,Fergus,Ivo,Chidi,Benoit,Rhys,Gus,Anton,Hamid,Jun,Emeka,Silvio,Abel,Matteo,Idris,Lev,Rufus,Klaus,Omar,Santiago,Femi,Hugh,Casper,Enzo,Yusuf".split(","),
  w: "Ines,Adaeze,Mei,Freya,Odile,Noor,Yuki,Teresa,Amina,Priya,Wren,Marguerite,Elif,Lucia,Agnes,Imogen,Zanele,Hana,Carmen,Bea,Solveig,Ling,Greta,Leila,Nadia,Rosalind,Alma,Keiko,Fatou,Marisol,Dilys,Petra,Colette,Tove,Runa,Saoirse,Vera,Pearl,Aiko,Zohra,Nell,Birdie,Ulla,Mira,Dalia,Thandi,Maud,Iris".split(",") };
