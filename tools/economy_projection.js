const model = {
  assumptions: {
    spendingIntoPower: '55-65%',
    freeRunsPerDungeon: 2,
    usesFreeWheelSpins: true,
    noStars: true,
  },
  projections: {
    day1: { casual: { points: '380-460', freeSpores: '120-180' }, active: { points: '850-1050', freeSpores: '280-360' } },
    day7: { casual: { points: '3200-4300', freeSpores: '1400-2000' }, active: { points: '7800-9800', freeSpores: '3200-4600' } },
    day30: { casual: { points: '17000-22000', freeSpores: '7500-10500' }, active: { points: '39000-52000', freeSpores: '18000-24000' } },
  },
};
console.log(JSON.stringify(model, null, 2));
