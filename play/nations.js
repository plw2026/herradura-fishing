// Two armies: names, call signs, what they drive, colours and flags.
const S=t=>t.split(',');
export const NAT={
 ua:{t:['Ukraine','Ucrania'],col:'#4aa8ff',dark:'#0b1a22c9',hex:0x3d9bff,band:0x2a7fe8,lang:'uk',cars:{tank:'Leopard 2',ifv:'Bradley',truck:'Kraz',heli:'Mi-8',spg:'M109',aa:'Gepard',bird:'Mi-24',assault:'Mi-8'},
  call:S('Sokil,Hrim,Bereza,Yastrub,Kobra,Karpaty,Sich,Dnipro,Skala,Iskra,Sova,Kedr,Mriya,Tur,Orel,Lys,Desna,Vyshnia'),
  sur:S('Kovalenko,Shevchuk,Bondarenko,Tkachenko,Kravets,Melnyk,Savchuk,Lysenko,Hrytsenko,Petrenko,Marchenko,Rudenko,Moroz,Oliynyk,Boyko,Kulyk,Polishchuk,Havryliuk,Zinchenko,Panchenko,Vasylenko,Klymenko,Yurchenko,Pavlenko,Demchuk,Romaniuk,Hnatiuk,Stetsko,Honchar,Kushnir,Bilyk,Chornyi,Sydorenko,Levchenko,Tarasiuk,Mazur,Danyliuk,Fedorenko,Kryvenko,Dovzhenko')},
 ru:{t:['Russia','Rusia'],col:'#ff6a55',dark:'#2a0f0cc9',hex:0xf04a36,band:0xe23a2c,lang:'ru',cars:{tank:'T-72',ifv:'BMP-2',truck:'Ural',heli:'Mi-24',spg:'Msta-S',aa:'Tunguska',bird:'Mi-24',assault:'Mi-8'},
  call:S('Sokol,Grom,Klyon,Ural,Buran,Baikal,Zarya,Sapsan,Altai,Almaz,Tayga,Granit,Sever,Rys,Topaz,Kama,Amur,Yenisei'),
  sur:S('Ivanov,Smirnov,Kuznetsov,Popov,Volkov,Sokolov,Lebedev,Kozlov,Novikov,Morozov,Pavlov,Semyonov,Golubev,Vinogradov,Bogdanov,Vorobyov,Fyodorov,Mikhailov,Belyaev,Tarasov,Belov,Komarov,Orlov,Kiselyov,Makarov,Andreev,Kovalyov,Ilyin,Gusev,Titov,Kuzmin,Baranov,Kulikov,Alekseev,Stepanov,Yakovlev,Sorokin,Sergeev,Zaitsev,Yegorov')}};
export const other=n=>n==='ru'?'ua':'ru';
/* the flag drawn on a small canvas */
export function flag(n,w=96,h=58){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),l=n==='ua'?['#0057b7','#ffd700']:['#f4f4f4','#1c3f9e','#d52b1e'];l.forEach((k,i)=>{x.fillStyle=k;x.fillRect(0,i*h/l.length,w,h/l.length+1)});return c}
