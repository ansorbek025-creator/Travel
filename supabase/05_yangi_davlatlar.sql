-- =====================================================================
--  5-qadam: SafarGo saytiga 13 ta yangi yo'nalish
--  Supabase → SQL Editor → New query → shu faylni joylashtiring → Run
--  Qayta ishga tushirsa ham bo'ladi (bir xil yo'nalish ikki marta qo'shilmaydi).
--  Narx — 1 kishi, 5 kecha uchun, dollarda (avvalgilari kabi).
-- =====================================================================

insert into public.destinations (id, agency_id, name, country, code, rating, price, off, tags, flight, img, description, sort)
select x.id, a.id, x.name, x.country, x.code, x.rating, x.price, x.off, x.tags, x.flight,
       'https://images.unsplash.com/' || x.photo || '?w=700&q=70&auto=format&fit=crop',
       x.description, x.sort
from public.agencies a,
(values
  ('edinburgh', 'Edinburg', 'Shotlandiya', 'EDI', 4.8, 780, 0, '{popular}'::text[], '8 s, 1 ta o''tish',
   'photo-1506377585622-bedcbb027afc',
   'Qadimiy qal''a, toshli ko''chalar va yashil tog''lar. Kechqurun shotland musiqasi ostida sayr — unutilmas.', 11),

  ('lapland', 'Laplandiya', 'Finlandiya', 'RVN', 4.9, 1150, 10, '{popular,offer}'::text[], '9 s, 1 ta o''tish',
   'photo-1483347756197-71ef80e95f73',
   'Shimoliy yog''du, Santa Klaus qishlog''i va bug''u chanalarida sayr. Qishki ertak — aynan shu yerda.', 12),

  ('switzerland', 'Shveytsariya Alplari', 'Shveytsariya', 'ZRH', 4.9, 980, 0, '{popular}'::text[], '8 s, 1 ta o''tish',
   'photo-1530122037265-a5f1f91d3b99',
   'Qorli cho''qqilar, sharsharali vodiylar va shinam yog''och uylar. Tog''-chang''i va toza havo.', 13),

  ('iceland', 'Islandiya', 'Islandiya', 'KEF', 4.8, 1250, 0, '{popular}'::text[], '10 s, 1 ta o''tish',
   'photo-1476610182048-b716b8518aae',
   'Sharsharalar, vulqonlar, qaynoq buloqlar va qora qumli plyajlar. Tabiat mo''jizalari oroli.', 14),

  ('norway', 'Norvegiya fyordlari', 'Norvegiya', 'BGO', 4.8, 1050, 0, '{popular}'::text[], '9 s, 1 ta o''tish',
   'photo-1601439678777-b2b3c56fa627',
   'Tik qoyalar orasidagi moviy fyordlar bo''ylab kemada sayr. Yozda — tun bo''yi quyosh.', 15),

  ('egypt', 'Qohira', 'Misr', 'CAI', 4.7, 450, 15, '{near,offer}'::text[], '5 s, 1 ta o''tish',
   'photo-1539650116574-8efeb43e2750',
   'Giza ehromlari, Sfinks va Nil bo''yidagi kechki sayr. Qishda ham iliq.', 16),

  ('london', 'London', 'Buyuk Britaniya', 'LHR', 4.7, 820, 0, '{popular}'::text[], '7 s 10 daq',
   'photo-1513635269975-59663e0ac1ad',
   'Tauer ko''prigi, Big Ben, muzeylar va Temza bo''yidagi sayr. Viza hujjatlarini o''zimiz tayyorlaymiz.', 17),

  ('barcelona', 'Barselona', 'Ispaniya', 'BCN', 4.8, 740, 0, '{popular}'::text[], '8 s, 1 ta o''tish',
   'photo-1583422409516-2895a77efded',
   'Gaudi binolari, Sagrada Familia va O''rta yer dengizi plyajlari. Tapas va flamenko.', 18),

  ('prague', 'Praga', 'Chexiya', 'PRG', 4.8, 590, 10, '{offer}'::text[], '7 s, 1 ta o''tish',
   'photo-1519677100203-a0e668c92439',
   'Karl ko''prigi, qizil tomli eski shahar va ertakdagi kabi qasrlar. Yevropaning eng arzon go''zal shahri.', 19),

  ('newyork', 'Nyu-York', 'AQSH', 'JFK', 4.7, 1350, 0, '{popular}'::text[], '13 s, 1 ta o''tish',
   'photo-1496442226666-8d4d0e62e6e9',
   'Tayms-skver, Ozodlik haykali va Markaziy park. Hech qachon uxlamaydigan shahar.', 20),

  ('kualalumpur', 'Kuala-Lumpur', 'Malayziya', 'KUL', 4.7, 690, 0, '{popular}'::text[], '7 s 30 daq',
   'photo-1596422846543-75c6fc197f07',
   'Petronas egizak minoralari, tropik bog''lar va mazali ko''cha taomlari. Langkavi orollariga ham yaqin.', 21),

  ('krabi', 'Krabi', 'Tailand', 'KBV', 4.8, 760, 15, '{popular,offer}'::text[], '9 s, 1 ta o''tish',
   'photo-1552465011-b4e21bf6e79a',
   'Ohaktosh qoyalar, zumrad dengiz va an''anaviy qayiqlarda orollar bo''ylab sayr.', 22),

  ('lisbon', 'Lissabon', 'Portugaliya', 'LIS', 4.7, 680, 0, '{}'::text[], '9 s, 1 ta o''tish',
   'photo-1585208798174-6cedd86e019a',
   'Sariq tramvaylar, tepaliklardagi rang-barang uylar va okean bo''yidagi quyosh botishi.', 23)
) as x(id, name, country, code, rating, price, off, tags, flight, photo, description, sort)
where a.slug = 'safargo'
on conflict (id) do nothing;

-- Tekshirish: SafarGo'dagi hamma yo'nalishlar soni (23 ta bo'lishi kerak)
select count(*) as yonalishlar_soni
from public.destinations d
join public.agencies a on a.id = d.agency_id
where a.slug = 'safargo';
