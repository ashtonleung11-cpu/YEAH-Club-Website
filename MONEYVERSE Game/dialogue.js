// The guide works without character dialogue. Add plain text here when ready.
const TownDialogue = (() => {
  const guide = {
    welcome: '',
    bank: '',
    business: '',
    exchange: '',
    market: '',
    pickup: '',
    dropoff: '',
    town: '',
    report: '',
  };

  const conversations = {
    business: {
      title: 'Business Owner',
      service: 'View businesses',
      quote: 'The purchase price buys you an asset. Profit is the cash that asset earns after costs. The two show up differently in your finances.',
      tip: 'A business starts earning the month after you buy it. An upgrade costs $1,000 and adds $150 to monthly profit, but you still sell the business for its original price.',
    },
    bank: {
      title: 'Banker',
      service: 'Open bank services',
      quote: 'Your liquid balance adds up cash, investments you can sell, and savings you can withdraw. Net worth includes businesses and CDs and subtracts what you owe.',
      tip: 'Savings earn monthly interest and can be withdrawn when you need cash. Certificates of deposit pay more, but the money is locked until the CD matures.',
    },
    exchange: {
      title: 'Investment Advisor',
      service: 'Trade investments',
      quote: 'Risk is how much your results can vary. A fund with smaller swings can still lose money, and a stock with more upside can fall further.',
      tip: 'Compare the current price with your average buy-in per share. The market tends to rise in a bull trend and fall in a bear trend. Individual stocks can go either way.',
    },
    market: {
      title: 'Market Manager',
      service: 'Visit Market Hall',
      quote: 'A bag of apples sells for $5. The grower gets $2, so you keep $3 per bag. Strawberries and herbs draw different crowds each month.',
      tip: 'The Fresh Produce Stand costs $1,200. Check the customer orders before you pick what to sell. The delivery board is here too.',
    },
    farmers: {
      title: 'Farmers Market Grower',
      service: 'Browse the Farmers Market',
      quote: 'Some mornings I sell every tray of herbs before the bread comes out of the oven. Other mornings everyone is here for rolls.',
      tip: 'Check which shop is in demand next month before you buy. For cash this month, take a delivery from the board.',
    },
    makers: {
      title: 'Makers Market Organizer',
      service: 'Browse the Makers Market',
      quote: 'My first poster order looked like easy money until I added up the tubes, tape, and delivery costs.',
      tip: 'Compare the payment with what you spend to pack the order. The customer pays when you arrive with the goods.',
    },
    library: {
      title: 'Librarian',
      service: 'Try the budgeting challenges',
      quote: 'Before you spend, work out what you need to keep on hand.',
      tip: 'Try a few examples from the game. You can reveal each answer when you’re ready.',
    },
    newsroom: {
      title: 'Editor',
      service: 'Read the economic archive',
      quote: 'The same economic event can hit your businesses and investments in different ways.',
      tip: 'After each month closes, you can look up its headline and see how much it changed your finances.',
    },
  };

  return { guide, conversations };
})();
