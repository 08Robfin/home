const shapes = new Map([
 [
  "art/bath",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path d=\"M29 85v14m62-14v14\" fill=\"none\" stroke=\"#183F36\" stroke-width=\"9\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M24 61V34a11 11 0 0 1 22 0v3\" fill=\"none\" stroke=\"#33789D\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M39 37h14\" fill=\"none\" stroke=\"#6ABBE4\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path fill=\"#33789D\" d=\"M14 58H106Q102 95 80 95H40Q18 95 14 58\"/><path fill=\"#A9DFFA\" d=\"M14 55H106Q100 88 80 88H40Q20 88 14 55\"/><circle cx=\"75\" cy=\"45\" r=\"16\" fill=\"#6ABBE4\"/><circle cx=\"92\" cy=\"50\" r=\"10\" fill=\"#A9DFFA\"/><circle cx=\"52\" cy=\"52\" r=\"12\" fill=\"#A9DFFA\"/><circle cx=\"76\" cy=\"42\" r=\"10\" fill=\"#E3F6FF\"/><rect x=\"9\" y=\"54\" width=\"102\" height=\"12\" rx=\"6\" fill=\"#6ABBE4\"/><rect x=\"9\" y=\"50\" width=\"102\" height=\"12\" rx=\"6\" fill=\"#E3F6FF\"/><path d=\"M33 72q3 7 11 7\" fill=\"none\" stroke=\"#E3F6FF\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><g transform=\"translate(91 21) scale(0.9)\"><path fill=\"#FFCA56\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g></g></svg>"
 ],
 [
  "art/trash",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"28\" y=\"40\" width=\"64\" height=\"66\" rx=\"14\" fill=\"#183F36\"/><rect x=\"28\" y=\"34\" width=\"64\" height=\"66\" rx=\"14\" fill=\"#258663\"/><path d=\"M46 31V19h28v12\" fill=\"none\" stroke=\"#183F36\" stroke-width=\"8\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"19\" y=\"31\" width=\"82\" height=\"12\" rx=\"6\" fill=\"#183F36\"/><rect x=\"19\" y=\"26\" width=\"82\" height=\"12\" rx=\"6\" fill=\"#50BF90\"/><path d=\"M43 55v29m17-29v29m17-29v29\" fill=\"none\" stroke=\"#95DB99\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/washer",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"21\" y=\"19\" width=\"78\" height=\"89\" rx=\"13\" fill=\"#33789D\"/><rect x=\"21\" y=\"13\" width=\"78\" height=\"89\" rx=\"13\" fill=\"#A9DFFA\"/><rect x=\"21\" y=\"13\" width=\"78\" height=\"23\" rx=\"10\" fill=\"#E3F6FF\"/><rect x=\"30\" y=\"21\" width=\"20\" height=\"7\" rx=\"3\" fill=\"#33789D\"/><circle cx=\"85\" cy=\"25\" r=\"6\" fill=\"#6ABBE4\"/><circle cx=\"60\" cy=\"68\" r=\"27\" fill=\"#FFFDF6\"/><circle cx=\"60\" cy=\"68\" r=\"21\" fill=\"#29495C\"/><path fill=\"#6ABBE4\" d=\"M39 68Q48 60 60 68T81 68A21 21 0 0 1 39 68\"/><circle cx=\"54\" cy=\"58\" r=\"4\" fill=\"#E3F6FF\"/><circle cx=\"66\" cy=\"61\" r=\"2.5\" fill=\"#A9DFFA\"/></g></svg>"
 ],
 [
  "art/vacuum",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path d=\"M32 88V30C32 5 89 9 89 36v24\" fill=\"none\" stroke=\"#29495C\" stroke-width=\"8\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M32 39v47\" fill=\"none\" stroke=\"#6ABBE4\" stroke-width=\"9\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"12\" y=\"91\" width=\"40\" height=\"12\" rx=\"5\" fill=\"#183F36\"/><rect x=\"12\" y=\"86\" width=\"40\" height=\"12\" rx=\"5\" fill=\"#50BF90\"/><rect x=\"57\" y=\"51\" width=\"47\" height=\"48\" rx=\"17\" fill=\"#315F49\"/><rect x=\"57\" y=\"45\" width=\"47\" height=\"48\" rx=\"17\" fill=\"#50BF90\"/><circle cx=\"82\" cy=\"87\" r=\"17\" fill=\"#183F36\"/><circle cx=\"82\" cy=\"87\" r=\"9\" fill=\"#95DB99\"/><path d=\"M69 60h9\" fill=\"none\" stroke=\"#DCFAE9\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/broom",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path d=\"M62 15v56\" fill=\"none\" stroke=\"#A65632\" stroke-width=\"11\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M60 15v42\" fill=\"none\" stroke=\"#E99435\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path fill=\"#E99435\" d=\"M35 62H87L102 99Q61 111 17 99Z\"/><path fill=\"#FFCA56\" d=\"M35 59H87L100 92Q61 104 20 92Z\"/><rect x=\"32\" y=\"53\" width=\"58\" height=\"16\" rx=\"7\" fill=\"#315F49\"/><rect x=\"32\" y=\"49\" width=\"58\" height=\"16\" rx=\"7\" fill=\"#50BF90\"/><path d=\"M43 83l-5 15m20-19-1 20m18-16 4 15\" fill=\"none\" stroke=\"#E99435\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><g transform=\"translate(25 31) scale(1)\"><path fill=\"#50BF90\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g></g></svg>"
 ],
 [
  "art/mop",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path d=\"M84 12 60 74\" fill=\"none\" stroke=\"#A65632\" stroke-width=\"9\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path fill=\"#33789D\" d=\"M20 47H100L90 98Q88 106 80 106H40Q32 106 30 98Z\"/><path fill=\"#6ABBE4\" d=\"M20 47H100L91 91Q89 99 81 99H39Q31 99 29 91Z\"/><circle cx=\"45\" cy=\"43\" r=\"14\" fill=\"#A9DFFA\"/><circle cx=\"30\" cy=\"45\" r=\"9\" fill=\"#E3F6FF\"/><circle cx=\"59\" cy=\"43\" r=\"8\" fill=\"#E3F6FF\"/><rect x=\"14\" y=\"47\" width=\"92\" height=\"13\" rx=\"6\" fill=\"#33789D\"/><rect x=\"14\" y=\"43\" width=\"92\" height=\"13\" rx=\"6\" fill=\"#A9DFFA\"/><path d=\"M29 58C31 94 89 94 91 58\" fill=\"none\" stroke=\"#29495C\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M49 83h22\" fill=\"none\" stroke=\"#E3F6FF\" stroke-width=\"9\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"37\" cy=\"20\" r=\"5\" fill=\"#6ABBE4\"/></g></svg>"
 ],
 [
  "art/spray",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path fill=\"#6955A5\" d=\"M70 29 83 49H73L57 31Z\"/><rect x=\"42\" y=\"22\" width=\"19\" height=\"25\" rx=\"4\" fill=\"#A490E5\"/><rect x=\"35\" y=\"16\" width=\"49\" height=\"15\" rx=\"6\" fill=\"#6955A5\"/><rect x=\"35\" y=\"12\" width=\"49\" height=\"15\" rx=\"6\" fill=\"#A490E5\"/><rect x=\"80\" y=\"13\" width=\"10\" height=\"14\" rx=\"3\" fill=\"#6955A5\"/><path fill=\"#258663\" d=\"M40 41H66Q66 55 78 63Q88 70 88 94Q88 106 76 106H36Q24 106 24 94V70Q24 61 34 56Z\"/><rect x=\"24\" y=\"62\" width=\"64\" height=\"38\" rx=\"10\" fill=\"#50BF90\"/><rect x=\"36\" y=\"37\" width=\"32\" height=\"11\" rx=\"4\" fill=\"#D9CEFF\"/><g transform=\"translate(55 80) scale(1.3)\"><path fill=\"#FFFDF6\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g><circle cx=\"98\" cy=\"28\" r=\"4\" fill=\"#6ABBE4\"/><circle cx=\"106\" cy=\"38\" r=\"3\" fill=\"#6ABBE4\"/><circle cx=\"97\" cy=\"44\" r=\"2\" fill=\"#6ABBE4\"/></g></svg>"
 ],
 [
  "art/dishes",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"14\" y=\"88\" width=\"91\" height=\"13\" rx=\"7\" fill=\"#33789D\"/><rect x=\"14\" y=\"83\" width=\"91\" height=\"13\" rx=\"7\" fill=\"#E3F6FF\"/><rect x=\"18\" y=\"71\" width=\"83\" height=\"13\" rx=\"7\" fill=\"#33789D\"/><rect x=\"18\" y=\"66\" width=\"83\" height=\"13\" rx=\"7\" fill=\"#A9DFFA\"/><rect x=\"12\" y=\"54\" width=\"96\" height=\"13\" rx=\"7\" fill=\"#6ABBE4\"/><rect x=\"12\" y=\"49\" width=\"96\" height=\"13\" rx=\"7\" fill=\"#E3F6FF\"/><g transform=\"rotate(-21 58 35)\"><rect x=\"32\" y=\"29\" width=\"55\" height=\"20\" rx=\"7\" fill=\"#258663\"/><rect x=\"32\" y=\"22\" width=\"55\" height=\"20\" rx=\"7\" fill=\"#FFCA56\"/><circle cx=\"44\" cy=\"30\" r=\"3\" fill=\"#E99435\"/><circle cx=\"65\" cy=\"34\" r=\"4\" fill=\"#E99435\"/></g><g transform=\"translate(92 23) scale(0.9)\"><path fill=\"#50BF90\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g></g></svg>"
 ],
 [
  "art/pot",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path d=\"M30 61H10m80 0h20M48 38V25h24v13\" fill=\"none\" stroke=\"#183F36\" stroke-width=\"9\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"19\" y=\"49\" width=\"82\" height=\"50\" rx=\"16\" fill=\"#B74341\"/><rect x=\"19\" y=\"43\" width=\"82\" height=\"50\" rx=\"16\" fill=\"#F46D59\"/><path d=\"M32 63V73Q32 80 41 80\" fill=\"none\" stroke=\"#FFB595\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path fill=\"#F46D59\" d=\"M16 47Q21 32 60 32T104 47Z\"/><rect x=\"13\" y=\"47\" width=\"94\" height=\"9\" rx=\"4\" fill=\"#B74341\"/><rect x=\"13\" y=\"43\" width=\"94\" height=\"9\" rx=\"4\" fill=\"#FFB595\"/></g></svg>"
 ],
 [
  "art/window",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"19\" y=\"21\" width=\"82\" height=\"85\" rx=\"10\" fill=\"#29495C\"/><rect x=\"19\" y=\"15\" width=\"82\" height=\"85\" rx=\"10\" fill=\"#33789D\"/><rect x=\"26\" y=\"22\" width=\"68\" height=\"70\" rx=\"5\" fill=\"#A9DFFA\"/><path fill=\"#E3F6FF\" d=\"M26 58 62 22H76L26 72ZM46 92 94 44V55L57 92Z\"/><path d=\"M60 21v74M24 57h70\" fill=\"none\" stroke=\"#33789D\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"12\" y=\"97\" width=\"96\" height=\"8\" rx=\"4\" fill=\"#29495C\"/><rect x=\"12\" y=\"93\" width=\"96\" height=\"8\" rx=\"4\" fill=\"#6ABBE4\"/><g transform=\"translate(90 31) scale(1.3)\"><path fill=\"#FFCA56\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g><g transform=\"translate(78 43) scale(0.6)\"><path fill=\"#FFFDF6\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g></g></svg>"
 ],
 [
  "art/plant",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path fill=\"#315F49\" d=\"M60 77Q9 79 11 34Q53 33 60 77\"/><path fill=\"#50BF90\" d=\"M59 77Q60 26 108 24Q108 72 59 77\"/><path fill=\"#95DB99\" d=\"M58 65Q32 38 54 9Q85 31 58 65\"/><path d=\"M60 74 88 46\" fill=\"none\" stroke=\"#258663\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path fill=\"#B74341\" d=\"M32 73H88L82 99Q81 106 74 106H46Q39 106 38 99Z\"/><path fill=\"#F46D59\" d=\"M32 73H88L83 94Q82 100 75 100H45Q38 100 37 94Z\"/><rect x=\"25\" y=\"68\" width=\"70\" height=\"13\" rx=\"5\" fill=\"#B74341\"/><rect x=\"25\" y=\"64\" width=\"70\" height=\"13\" rx=\"5\" fill=\"#FFB595\"/></g></svg>"
 ],
 [
  "art/recycling",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><g transform=\"rotate(-19 41 63)\"><rect x=\"27\" y=\"19\" width=\"21\" height=\"32\" rx=\"4\" fill=\"#258663\"/><rect x=\"13\" y=\"46\" width=\"49\" height=\"54\" rx=\"13\" fill=\"#315F49\"/><rect x=\"13\" y=\"40\" width=\"49\" height=\"54\" rx=\"13\" fill=\"#50BF90\"/><rect x=\"24\" y=\"13\" width=\"27\" height=\"11\" rx=\"4\" fill=\"#315F49\"/><rect x=\"13\" y=\"58\" width=\"49\" height=\"23\" rx=\"1\" fill=\"#D5F3BD\"/></g><rect x=\"56\" y=\"48\" width=\"47\" height=\"57\" rx=\"9\" fill=\"#A65632\"/><rect x=\"56\" y=\"42\" width=\"47\" height=\"57\" rx=\"9\" fill=\"#FFCA56\"/><rect x=\"54\" y=\"39\" width=\"51\" height=\"10\" rx=\"5\" fill=\"#FFF2CB\"/><rect x=\"54\" y=\"91\" width=\"51\" height=\"10\" rx=\"5\" fill=\"#E99435\"/><path d=\"M69 72a11 11 0 1 1 6 8m-1-14-5 7-7-5\" fill=\"none\" stroke=\"#A65632\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/house",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"76\" y=\"21\" width=\"15\" height=\"31\" rx=\"4\" fill=\"#315F49\"/><rect x=\"22\" y=\"51\" width=\"76\" height=\"54\" rx=\"8\" fill=\"#E99435\"/><rect x=\"22\" y=\"45\" width=\"76\" height=\"54\" rx=\"8\" fill=\"#FFF2CB\"/><path fill=\"#FFF2CB\" d=\"M22 47 60 17 98 47V59H22Z\"/><path d=\"M15 54 60 17 105 54\" fill=\"none\" stroke=\"#315F49\" stroke-width=\"15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M15 49 60 12 105 49\" fill=\"none\" stroke=\"#50BF90\" stroke-width=\"13\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"35\" y=\"64\" width=\"25\" height=\"36\" rx=\"5\" fill=\"#315F49\"/><circle cx=\"53\" cy=\"83\" r=\"3\" fill=\"#FFCA56\"/><rect x=\"68\" y=\"63\" width=\"19\" height=\"19\" rx=\"4\" fill=\"#6ABBE4\"/><path fill=\"#E3F6FF\" d=\"M69 74 79 64H85L69 80Z\"/></g></svg>"
 ],
 [
  "art/sofa",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path d=\"M29 85v14m62-14v14\" fill=\"none\" stroke=\"#183F36\" stroke-width=\"9\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"20\" y=\"32\" width=\"80\" height=\"53\" rx=\"15\" fill=\"#6955A5\"/><rect x=\"20\" y=\"26\" width=\"80\" height=\"53\" rx=\"15\" fill=\"#A490E5\"/><path d=\"M60 37v29\" fill=\"none\" stroke=\"#6955A5\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"9\" y=\"60\" width=\"102\" height=\"33\" rx=\"11\" fill=\"#6955A5\"/><rect x=\"9\" y=\"54\" width=\"102\" height=\"33\" rx=\"11\" fill=\"#A490E5\"/><rect x=\"24\" y=\"59\" width=\"72\" height=\"19\" rx=\"8\" fill=\"#D9CEFF\"/><rect x=\"10\" y=\"51\" width=\"17\" height=\"27\" rx=\"8\" fill=\"#D9CEFF\"/><rect x=\"93\" y=\"51\" width=\"17\" height=\"27\" rx=\"8\" fill=\"#D9CEFF\"/></g></svg>"
 ],
 [
  "art/bed",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path d=\"M29 85v14m62-14v14\" fill=\"none\" stroke=\"#183F36\" stroke-width=\"9\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"20\" y=\"26\" width=\"80\" height=\"58\" rx=\"13\" fill=\"#A65632\"/><rect x=\"20\" y=\"20\" width=\"80\" height=\"58\" rx=\"13\" fill=\"#E99435\"/><rect x=\"27\" y=\"31\" width=\"30\" height=\"26\" rx=\"8\" fill=\"#FFFDF6\"/><rect x=\"63\" y=\"31\" width=\"30\" height=\"26\" rx=\"8\" fill=\"#FFFDF6\"/><rect x=\"12\" y=\"55\" width=\"96\" height=\"39\" rx=\"9\" fill=\"#6955A5\"/><rect x=\"12\" y=\"49\" width=\"96\" height=\"39\" rx=\"9\" fill=\"#A490E5\"/><rect x=\"12\" y=\"48\" width=\"96\" height=\"13\" rx=\"6\" fill=\"#D9CEFF\"/><path d=\"M28 71v9m12-9v9\" fill=\"none\" stroke=\"#D9CEFF\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/bulb",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"44\" y=\"82\" width=\"32\" height=\"23\" rx=\"10\" fill=\"#183F36\"/><rect x=\"44\" y=\"76\" width=\"32\" height=\"23\" rx=\"10\" fill=\"#52736E\"/><rect x=\"40\" y=\"74\" width=\"40\" height=\"15\" rx=\"6\" fill=\"#183F36\"/><path fill=\"#E99435\" d=\"M43 81C43 68 26 66 26 44A34 34 0 0 1 94 44C94 66 77 68 77 81Z\"/><circle cx=\"60\" cy=\"43\" r=\"33\" fill=\"#FFCA56\"/><path d=\"M39 43Q40 28 56 23\" fill=\"none\" stroke=\"#FFF2CB\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M60 78V58M50 49l10 10 10-10\" fill=\"none\" stroke=\"#A65632\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M50 92h20\" fill=\"none\" stroke=\"#A2BFB6\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/key",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><g transform=\"rotate(26 60 60)\"><rect x=\"50\" y=\"44\" width=\"20\" height=\"67\" rx=\"5\" fill=\"#A65632\"/><rect x=\"50\" y=\"40\" width=\"20\" height=\"67\" rx=\"5\" fill=\"#FFCA56\"/><rect x=\"64\" y=\"80\" width=\"17\" height=\"10\" rx=\"3\" fill=\"#E99435\"/><rect x=\"63\" y=\"96\" width=\"22\" height=\"11\" rx=\"3\" fill=\"#E99435\"/><circle cx=\"60\" cy=\"39\" r=\"28\" fill=\"#A65632\"/><circle cx=\"60\" cy=\"34\" r=\"28\" fill=\"#FFCA56\"/><circle cx=\"60\" cy=\"28\" r=\"11\" fill=\"#E99435\"/><circle cx=\"60\" cy=\"26\" r=\"8\" fill=\"#FFF2CB\"/><path d=\"M56 67v29\" fill=\"none\" stroke=\"#FFF2CB\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></g></svg>"
 ],
 [
  "art/wifi",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path d=\"M25 69 16 31m79 38 9-38\" fill=\"none\" stroke=\"#29495C\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"12\" y=\"71\" width=\"96\" height=\"29\" rx=\"10\" fill=\"#315F49\"/><rect x=\"12\" y=\"65\" width=\"96\" height=\"29\" rx=\"10\" fill=\"#50BF90\"/><circle cx=\"27\" cy=\"79\" r=\"4\" fill=\"#183F36\"/><circle cx=\"41\" cy=\"79\" r=\"4\" fill=\"#D5F3BD\"/><rect x=\"72\" y=\"76\" width=\"22\" height=\"6\" rx=\"3\" fill=\"#315F49\"/><path d=\"M35 28Q60 6 85 28M46 41Q60 29 74 41\" fill=\"none\" stroke=\"#258663\" stroke-width=\"8\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"60\" cy=\"51\" r=\"5\" fill=\"#50BF90\"/></g></svg>"
 ],
 [
  "art/tools",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><g transform=\"rotate(26 60 60)\"><rect x=\"50\" y=\"37\" width=\"19\" height=\"72\" rx=\"7\" fill=\"#A65632\"/><rect x=\"50\" y=\"32\" width=\"19\" height=\"72\" rx=\"7\" fill=\"#E99435\"/><rect x=\"48\" y=\"62\" width=\"23\" height=\"43\" rx=\"7\" fill=\"#F46D59\"/><rect x=\"30\" y=\"16\" width=\"47\" height=\"31\" rx=\"8\" fill=\"#52736E\"/><path fill=\"#52736E\" d=\"M65 16Q97 16 98 47Q82 33 68 43Z\"/><rect x=\"19\" y=\"16\" width=\"19\" height=\"35\" rx=\"5\" fill=\"#29495C\"/><rect x=\"19\" y=\"12\" width=\"19\" height=\"35\" rx=\"5\" fill=\"#A2BFB6\"/><path d=\"M49 24h14\" fill=\"none\" stroke=\"#A2BFB6\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></g></svg>"
 ],
 [
  "art/box",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path fill=\"#A65632\" d=\"M15 45 60 26 105 45V88L60 109 15 88Z\"/><path fill=\"#E99435\" d=\"M15 42 60 60V103L15 82Z\"/><path fill=\"#FFCA56\" d=\"M60 60 105 42V82L60 103Z\"/><path fill=\"#A65632\" d=\"M15 42 60 22 105 42 60 61Z\"/><path fill=\"#FFF2CB\" d=\"M15 42 60 22 49 10 5 29ZM60 22 105 42 115 29 71 10Z\"/><path fill=\"#FFCA56\" d=\"M15 42 60 61 47 75 5 56Z\"/><path fill=\"#FFF2CB\" d=\"M60 61 105 42 115 56 73 75Z\"/></g></svg>"
 ],
 [
  "art/groceries",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><g transform=\"rotate(-36 40 38)\"><rect x=\"24\" y=\"16\" width=\"28\" height=\"66\" rx=\"14\" fill=\"#E99435\"/><rect x=\"24\" y=\"10\" width=\"28\" height=\"66\" rx=\"14\" fill=\"#FFCA56\"/><path d=\"M27 28h11M27 40h11\" fill=\"none\" stroke=\"#FFF2CB\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g transform=\"translate(49 8) scale(.54)\"><path d=\"M61 46Q62 29 52 17\" fill=\"none\" stroke=\"#A65632\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path fill=\"#258663\" d=\"M62 35Q65 9 92 12Q91 36 62 35\"/><path fill=\"#B74341\" d=\"M60 42C5 17 12 106 46 106Q60 101 74 106C108 106 115 17 60 42\"/><path fill=\"#F46D59\" d=\"M60 38C5 13 12 99 46 99Q60 94 74 99C108 99 115 13 60 38\"/><path d=\"M33 60Q34 48 45 48\" fill=\"none\" stroke=\"#FFB595\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><path fill=\"#315F49\" d=\"M13 49H107L96 94Q94 102 85 102H35Q26 102 24 94Z\"/><path fill=\"#50BF90\" d=\"M13 49H107L96 87Q94 95 85 95H35Q26 95 24 87Z\"/><rect x=\"8\" y=\"47\" width=\"104\" height=\"14\" rx=\"6\" fill=\"#258663\"/><rect x=\"8\" y=\"43\" width=\"104\" height=\"14\" rx=\"6\" fill=\"#95DB99\"/><path d=\"M37 68l3 14m20-14v14m23-14-3 14\" fill=\"none\" stroke=\"#315F49\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/milk",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"30\" y=\"38\" width=\"60\" height=\"71\" rx=\"6\" fill=\"#33789D\"/><rect x=\"30\" y=\"32\" width=\"60\" height=\"71\" rx=\"6\" fill=\"#A9DFFA\"/><rect x=\"70\" y=\"33\" width=\"20\" height=\"70\" rx=\"4\" fill=\"#6ABBE4\"/><path fill=\"#E3F6FF\" d=\"M30 37 44 17H76L70 37Z\"/><path fill=\"#33789D\" d=\"M70 37 76 17 90 37Z\"/><rect x=\"43\" y=\"10\" width=\"34\" height=\"10\" rx=\"3\" fill=\"#6ABBE4\"/><g transform=\"translate(50 67)\"><path fill=\"#33789D\" d=\"M0-15C-3-9-11-2-11 5a11 11 0 0 0 22 0C11-2 3-9 0-15\"/></g><path d=\"M45 69q0 6 5 6\" fill=\"none\" stroke=\"#E3F6FF\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/bread",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"16\" y=\"41\" width=\"88\" height=\"46\" rx=\"22\" fill=\"#A65632\"/><rect x=\"16\" y=\"35\" width=\"88\" height=\"46\" rx=\"22\" fill=\"#FFCA56\"/><path fill=\"#E99435\" d=\"M17 63Q60 77 103 63Q100 82 82 82H38Q21 82 17 63Z\"/><path d=\"M40 38l-7 13m28-13-7 13m28-13-7 13\" fill=\"none\" stroke=\"#FFF2CB\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/apple",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path d=\"M61 46Q62 29 52 17\" fill=\"none\" stroke=\"#A65632\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path fill=\"#258663\" d=\"M62 35Q65 9 92 12Q91 36 62 35\"/><path fill=\"#B74341\" d=\"M60 42C5 17 12 106 46 106Q60 101 74 106C108 106 115 17 60 42\"/><path fill=\"#F46D59\" d=\"M60 38C5 13 12 99 46 99Q60 94 74 99C108 99 115 13 60 38\"/><path d=\"M33 60Q34 48 45 48\" fill=\"none\" stroke=\"#FFB595\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/coffee",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path d=\"M79 43H95C119 43 110 80 85 76\" fill=\"none\" stroke=\"#E99435\" stroke-width=\"11\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"16\" y=\"44\" width=\"74\" height=\"55\" rx=\"19\" fill=\"#A65632\"/><rect x=\"16\" y=\"38\" width=\"74\" height=\"55\" rx=\"19\" fill=\"#FFCA56\"/><ellipse cx=\"53\" cy=\"40\" rx=\"37\" ry=\"12\" fill=\"#FFF2CB\"/><ellipse cx=\"53\" cy=\"41\" rx=\"29\" ry=\"7\" fill=\"#A65632\"/><path d=\"M29 59q0 15 10 18\" fill=\"none\" stroke=\"#FFF2CB\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M43 22q-6-5 0-12M62 22q-6-5 0-12\" fill=\"none\" stroke=\"#52736E\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/roll",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"14\" y=\"27\" width=\"75\" height=\"60\" rx=\"8\" fill=\"#A9DFFA\"/><ellipse cx=\"51\" cy=\"85\" rx=\"37\" ry=\"14\" fill=\"#6ABBE4\"/><ellipse cx=\"51\" cy=\"80\" rx=\"37\" ry=\"14\" fill=\"#A9DFFA\"/><path fill=\"#E3F6FF\" d=\"M51 41Q86 40 89 27V64Q88 83 109 89L65 105Q51 98 51 82Z\"/><ellipse cx=\"51\" cy=\"27\" rx=\"37\" ry=\"15\" fill=\"#E3F6FF\"/><ellipse cx=\"51\" cy=\"27\" rx=\"16\" ry=\"7\" fill=\"#33789D\"/><path d=\"M60 75l4-1m8-2 4-1m7-3 2-1\" fill=\"none\" stroke=\"#6ABBE4\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/soap",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path d=\"M54 35V14H88l6 5M41 14h16\" fill=\"none\" stroke=\"#315F49\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"26\" y=\"44\" width=\"60\" height=\"62\" rx=\"15\" fill=\"#315F49\"/><rect x=\"26\" y=\"38\" width=\"60\" height=\"62\" rx=\"15\" fill=\"#50BF90\"/><rect x=\"40\" y=\"28\" width=\"32\" height=\"15\" rx=\"5\" fill=\"#258663\"/><rect x=\"34\" y=\"54\" width=\"44\" height=\"32\" rx=\"7\" fill=\"#DCFAE9\"/><g transform=\"translate(56 70) scale(1.1)\"><path fill=\"#258663\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g><g transform=\"translate(98 49)\"><path fill=\"#6ABBE4\" d=\"M0-15C-3-9-11-2-11 5a11 11 0 0 0 22 0C11-2 3-9 0-15\"/></g></g></svg>"
 ],
 [
  "art/eggs",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path fill=\"#258663\" d=\"M14 44Q10 20 28 20H92Q110 20 106 44L99 70H21Z\"/><rect x=\"21\" y=\"28\" width=\"78\" height=\"28\" rx=\"8\" fill=\"#315F49\"/><g transform=\"translate(31 63)\"><path fill=\"#FFF2CB\" d=\"M0-28C-14-28-22 13 0 13S14-28 0-28\"/></g><g transform=\"translate(60 63)\"><path fill=\"#FFB595\" d=\"M0-28C-14-28-22 13 0 13S14-28 0-28\"/></g><g transform=\"translate(89 63)\"><path fill=\"#FFF2CB\" d=\"M0-28C-14-28-22 13 0 13S14-28 0-28\"/></g><rect x=\"15\" y=\"67\" width=\"90\" height=\"30\" rx=\"8\" fill=\"#315F49\"/><rect x=\"15\" y=\"61\" width=\"90\" height=\"30\" rx=\"8\" fill=\"#50BF90\"/><rect x=\"10\" y=\"59\" width=\"100\" height=\"10\" rx=\"4\" fill=\"#95DB99\"/><rect x=\"44\" y=\"61\" width=\"32\" height=\"18\" rx=\"4\" fill=\"#D5F3BD\"/></g></svg>"
 ],
 [
  "art/receipt",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"25\" y=\"19\" width=\"70\" height=\"86\" rx=\"7\" fill=\"#6955A5\"/><rect x=\"25\" y=\"13\" width=\"70\" height=\"86\" rx=\"7\" fill=\"#D9CEFF\"/><path fill=\"#F4F0FF\" d=\"M25 20Q25 13 32 13H88Q95 13 95 20V95L83 87 72 95 60 87 48 95 37 87 25 95Z\"/><path d=\"M39 30h22M39 46h42M39 58h19m18 0h5\" fill=\"none\" stroke=\"#A490E5\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M64 74h17\" fill=\"none\" stroke=\"#6955A5\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/card",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><g transform=\"rotate(-24 60 60)\"><rect x=\"17\" y=\"33\" width=\"86\" height=\"54\" rx=\"9\" fill=\"#6955A5\"/><rect x=\"17\" y=\"27\" width=\"86\" height=\"54\" rx=\"9\" fill=\"#A490E5\"/></g><rect x=\"11\" y=\"44\" width=\"98\" height=\"61\" rx=\"12\" fill=\"#315F49\"/><rect x=\"11\" y=\"38\" width=\"98\" height=\"61\" rx=\"12\" fill=\"#50BF90\"/><rect x=\"11\" y=\"51\" width=\"98\" height=\"12\" rx=\"0\" fill=\"#315F49\"/><rect x=\"24\" y=\"73\" width=\"21\" height=\"14\" rx=\"4\" fill=\"#FFCA56\"/><path d=\"M77 84h18\" fill=\"none\" stroke=\"#DCFAE9\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/coins",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"16\" y=\"94\" width=\"58\" height=\"11\" rx=\"5\" fill=\"#A65632\"/><rect x=\"16\" y=\"90\" width=\"58\" height=\"11\" rx=\"5\" fill=\"#FFCA56\"/><rect x=\"26\" y=\"93\" width=\"13\" height=\"5\" rx=\"2\" fill=\"#FFF2CB\"/><rect x=\"16\" y=\"81\" width=\"58\" height=\"11\" rx=\"5\" fill=\"#A65632\"/><rect x=\"16\" y=\"77\" width=\"58\" height=\"11\" rx=\"5\" fill=\"#FFCA56\"/><rect x=\"26\" y=\"80\" width=\"13\" height=\"5\" rx=\"2\" fill=\"#FFF2CB\"/><rect x=\"16\" y=\"68\" width=\"58\" height=\"11\" rx=\"5\" fill=\"#A65632\"/><rect x=\"16\" y=\"64\" width=\"58\" height=\"11\" rx=\"5\" fill=\"#FFCA56\"/><rect x=\"26\" y=\"67\" width=\"13\" height=\"5\" rx=\"2\" fill=\"#FFF2CB\"/><rect x=\"16\" y=\"55\" width=\"58\" height=\"11\" rx=\"5\" fill=\"#A65632\"/><rect x=\"16\" y=\"51\" width=\"58\" height=\"11\" rx=\"5\" fill=\"#FFCA56\"/><rect x=\"26\" y=\"54\" width=\"13\" height=\"5\" rx=\"2\" fill=\"#FFF2CB\"/><g transform=\"translate(46 28) scale(0.94)\"><circle cx=\"0\" cy=\"4\" r=\"20\" fill=\"#A65632\"/><circle cx=\"0\" cy=\"0\" r=\"20\" fill=\"#FFCA56\"/><circle cx=\"0\" cy=\"0\" r=\"14\" fill=\"#E99435\"/><circle cx=\"0\" cy=\"0\" r=\"10\" fill=\"#FFCA56\"/><circle cx=\"0\" cy=\"0\" r=\"4\" fill=\"#FFF2CB\"/></g><g transform=\"translate(81 76) scale(1.33)\"><circle cx=\"0\" cy=\"4\" r=\"20\" fill=\"#A65632\"/><circle cx=\"0\" cy=\"0\" r=\"20\" fill=\"#FFCA56\"/><circle cx=\"0\" cy=\"0\" r=\"14\" fill=\"#E99435\"/><circle cx=\"0\" cy=\"0\" r=\"10\" fill=\"#FFCA56\"/><circle cx=\"0\" cy=\"0\" r=\"4\" fill=\"#FFF2CB\"/></g></g></svg>"
 ],
 [
  "art/split",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path fill=\"#315F49\" d=\"M55 21A43 43 0 1 0 98 64H55Z\"/><path fill=\"#50BF90\" d=\"M55 14A43 43 0 1 0 98 57H55Z\"/><path fill=\"#E99435\" d=\"M64 13V55H106A42 42 0 0 0 64 13\"/><path fill=\"#FFCA56\" d=\"M64 8V49H106A42 42 0 0 0 64 8\"/><path d=\"M27 57Q27 79 49 84\" fill=\"none\" stroke=\"#DCFAE9\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/transfer",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"10\" y=\"26\" width=\"67\" height=\"43\" rx=\"8\" fill=\"#315F49\"/><rect x=\"10\" y=\"20\" width=\"67\" height=\"43\" rx=\"8\" fill=\"#50BF90\"/><rect x=\"17\" y=\"27\" width=\"53\" height=\"29\" rx=\"5\" fill=\"#D5F3BD\"/><circle cx=\"44\" cy=\"41\" r=\"11\" fill=\"#258663\"/><g transform=\"translate(86 79) scale(1.12)\"><circle cx=\"0\" cy=\"4\" r=\"20\" fill=\"#A65632\"/><circle cx=\"0\" cy=\"0\" r=\"20\" fill=\"#FFCA56\"/><circle cx=\"0\" cy=\"0\" r=\"14\" fill=\"#E99435\"/><circle cx=\"0\" cy=\"0\" r=\"10\" fill=\"#FFCA56\"/><circle cx=\"0\" cy=\"0\" r=\"4\" fill=\"#FFF2CB\"/></g><path d=\"M89 23h8v16m-8-5 8 8 8-8M51 92H29V77m-9 7 9-9 9 9\" fill=\"none\" stroke=\"#33789D\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/pending",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><circle cx=\"60\" cy=\"62\" r=\"46\" fill=\"#6955A5\"/><circle cx=\"60\" cy=\"56\" r=\"46\" fill=\"#A490E5\"/><circle cx=\"60\" cy=\"56\" r=\"36\" fill=\"#F4F0FF\"/><path d=\"M60 32v25l17 9\" fill=\"none\" stroke=\"#6955A5\" stroke-width=\"8\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"60\" cy=\"57\" r=\"6\" fill=\"#FFCA56\"/></g></svg>"
 ],
 [
  "art/confirmed",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><circle cx=\"60\" cy=\"64\" r=\"46\" fill=\"#315F49\"/><circle cx=\"60\" cy=\"57\" r=\"46\" fill=\"#50BF90\"/><path d=\"M37 58l15 15 31-34\" fill=\"none\" stroke=\"#FFFDF6\" stroke-width=\"12\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/pig",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path d=\"M29 85v14m62-14v14\" fill=\"none\" stroke=\"#183F36\" stroke-width=\"9\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M24 61Q5 65 10 49Q17 42 21 50\" fill=\"none\" stroke=\"#B74341\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"19\" y=\"40\" width=\"82\" height=\"55\" rx=\"26\" fill=\"#B74341\"/><rect x=\"19\" y=\"34\" width=\"82\" height=\"55\" rx=\"26\" fill=\"#F46D59\"/><path fill=\"#F46D59\" d=\"M69 41Q78 22 92 25L91 49Z\"/><rect x=\"86\" y=\"58\" width=\"24\" height=\"21\" rx=\"6\" fill=\"#FFB595\"/><circle cx=\"80\" cy=\"54\" r=\"4\" fill=\"#183F36\"/><path d=\"M97 67v4m-60-26h23\" fill=\"none\" stroke=\"#B74341\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><g transform=\"translate(48 21) scale(0.7)\"><circle cx=\"0\" cy=\"4\" r=\"20\" fill=\"#A65632\"/><circle cx=\"0\" cy=\"0\" r=\"20\" fill=\"#FFCA56\"/><circle cx=\"0\" cy=\"0\" r=\"14\" fill=\"#E99435\"/><circle cx=\"0\" cy=\"0\" r=\"10\" fill=\"#FFCA56\"/><circle cx=\"0\" cy=\"0\" r=\"4\" fill=\"#FFF2CB\"/></g></g></svg>"
 ],
 [
  "art/chores",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"23\" y=\"23\" width=\"74\" height=\"86\" rx=\"11\" fill=\"#315F49\"/><rect x=\"23\" y=\"17\" width=\"74\" height=\"86\" rx=\"11\" fill=\"#50BF90\"/><rect x=\"30\" y=\"24\" width=\"60\" height=\"71\" rx=\"7\" fill=\"#FFFDF6\"/><rect x=\"42\" y=\"16\" width=\"36\" height=\"16\" rx=\"5\" fill=\"#A65632\"/><rect x=\"42\" y=\"12\" width=\"36\" height=\"16\" rx=\"5\" fill=\"#FFCA56\"/><path d=\"M39 49l4 4 8-9m-12 23 4 4 8-9\" fill=\"none\" stroke=\"#258663\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M61 49h18M61 67h16M40 84h37\" fill=\"none\" stroke=\"#A2BFB6\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/calendar",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"14\" y=\"29\" width=\"92\" height=\"75\" rx=\"13\" fill=\"#6955A5\"/><rect x=\"14\" y=\"23\" width=\"92\" height=\"75\" rx=\"13\" fill=\"#D9CEFF\"/><rect x=\"20\" y=\"29\" width=\"80\" height=\"62\" rx=\"8\" fill=\"#FFFDF6\"/><rect x=\"14\" y=\"21\" width=\"92\" height=\"26\" rx=\"9\" fill=\"#A490E5\"/><path d=\"M36 15v15m48-15v15\" fill=\"none\" stroke=\"#6955A5\" stroke-width=\"9\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M48 69l8 8 17-18\" fill=\"none\" stroke=\"#258663\" stroke-width=\"8\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/invite",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"12\" y=\"35\" width=\"96\" height=\"65\" rx=\"11\" fill=\"#A65632\"/><rect x=\"12\" y=\"29\" width=\"96\" height=\"65\" rx=\"11\" fill=\"#FFCA56\"/><path fill=\"#E99435\" d=\"M12 84 53 55H67L108 84Q107 94 97 94H23Q13 94 12 84\"/><path fill=\"#FFF2CB\" d=\"M13 35Q14 29 23 29H97Q106 29 107 35L66 64Q60 68 54 64Z\"/><circle cx=\"60\" cy=\"62\" r=\"13\" fill=\"#B74341\"/><circle cx=\"60\" cy=\"59\" r=\"13\" fill=\"#F46D59\"/><path fill=\"#FFFDF6\" d=\"M52 59 60 52 68 59V65H52Z\"/></g></svg>"
 ],
 [
  "art/bell",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><circle cx=\"60\" cy=\"91\" r=\"14\" fill=\"#A65632\"/><rect x=\"53\" y=\"10\" width=\"14\" height=\"22\" rx=\"7\" fill=\"#A65632\"/><path fill=\"#FFCA56\" d=\"M18 83Q30 74 30 51A30 30 0 0 1 90 51Q90 74 102 83Z\"/><path d=\"M43 53q0-12 10-17\" fill=\"none\" stroke=\"#FFF2CB\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"16\" y=\"81\" width=\"88\" height=\"12\" rx=\"6\" fill=\"#A65632\"/><rect x=\"16\" y=\"77\" width=\"88\" height=\"12\" rx=\"6\" fill=\"#E99435\"/><circle cx=\"90\" cy=\"28\" r=\"14\" fill=\"#F46D59\"/></g></svg>"
 ],
 [
  "art/away",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path d=\"M29 85v14m62-14v14\" fill=\"none\" stroke=\"#183F36\" stroke-width=\"9\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M45 38V18h30v20\" fill=\"none\" stroke=\"#183F36\" stroke-width=\"8\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"13\" y=\"39\" width=\"94\" height=\"57\" rx=\"12\" fill=\"#A65632\"/><rect x=\"13\" y=\"33\" width=\"94\" height=\"57\" rx=\"12\" fill=\"#FFCA56\"/><rect x=\"29\" y=\"33\" width=\"9\" height=\"57\" rx=\"3\" fill=\"#E99435\"/><rect x=\"82\" y=\"33\" width=\"9\" height=\"57\" rx=\"3\" fill=\"#E99435\"/><g transform=\"rotate(-28 60 62)\"><rect x=\"45\" y=\"52\" width=\"30\" height=\"21\" rx=\"4\" fill=\"#E3F6FF\"/><circle cx=\"55\" cy=\"61\" r=\"5\" fill=\"#6ABBE4\"/></g></g></svg>"
 ],
 [
  "art/swap",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><circle cx=\"43\" cy=\"49\" r=\"11\" fill=\"#A490E5\"/><rect x=\"25\" y=\"63\" width=\"36\" height=\"20\" rx=\"10\" fill=\"#A490E5\"/><circle cx=\"78\" cy=\"49\" r=\"11\" fill=\"#50BF90\"/><rect x=\"61\" y=\"63\" width=\"36\" height=\"20\" rx=\"10\" fill=\"#50BF90\"/><path d=\"M27 32Q59 1 92 30M92 16v15H77\" fill=\"none\" stroke=\"#258663\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M93 89Q59 117 28 89m0 14V88h15\" fill=\"none\" stroke=\"#6955A5\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></svg>"
 ],
 [
  "art/board",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><rect x=\"12\" y=\"25\" width=\"96\" height=\"77\" rx=\"9\" fill=\"#A65632\"/><rect x=\"12\" y=\"19\" width=\"96\" height=\"77\" rx=\"9\" fill=\"#FFCA56\"/><rect x=\"19\" y=\"26\" width=\"82\" height=\"63\" rx=\"6\" fill=\"#E99435\"/><g transform=\"rotate(-20 44 54)\"><rect x=\"26\" y=\"38\" width=\"35\" height=\"41\" rx=\"3\" fill=\"#A65632\"/><rect x=\"26\" y=\"35\" width=\"35\" height=\"41\" rx=\"3\" fill=\"#FFFDF6\"/><circle cx=\"43\" cy=\"39\" r=\"5\" fill=\"#F46D59\"/><path d=\"M34 52h18M34 61h12\" fill=\"none\" stroke=\"#A2BFB6\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g transform=\"rotate(7 77 58)\"><rect x=\"62\" y=\"47\" width=\"30\" height=\"35\" rx=\"3\" fill=\"#6955A5\"/><rect x=\"62\" y=\"44\" width=\"30\" height=\"35\" rx=\"3\" fill=\"#D9CEFF\"/><circle cx=\"76\" cy=\"46\" r=\"5\" fill=\"#315F49\"/></g></g></svg>"
 ],
 [
  "art/trophy",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"rotate(10 60 60)\"><path d=\"M31 30H12Q12 62 40 62m49-32h19Q108 62 80 62\" fill=\"none\" stroke=\"#E99435\" stroke-width=\"9\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"53\" y=\"63\" width=\"14\" height=\"34\" rx=\"3\" fill=\"#E99435\"/><rect x=\"28\" y=\"93\" width=\"64\" height=\"13\" rx=\"5\" fill=\"#183F36\"/><rect x=\"28\" y=\"89\" width=\"64\" height=\"13\" rx=\"5\" fill=\"#315F49\"/><path fill=\"#E99435\" d=\"M27 20H93Q93 78 60 78T27 20\"/><path fill=\"#FFCA56\" d=\"M27 15H93Q93 70 60 70T27 15\"/><rect x=\"23\" y=\"13\" width=\"74\" height=\"10\" rx=\"5\" fill=\"#FFF2CB\"/><g transform=\"translate(60 44) scale(1.4)\"><path fill=\"#FFFDF6\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g></g></svg>"
 ],
 [
  "scenes/move-in",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 240 144\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"translate(48 0) scale(1.08) rotate(-7 60 60)\"><rect x=\"76\" y=\"21\" width=\"15\" height=\"31\" rx=\"4\" fill=\"#315F49\"/><rect x=\"22\" y=\"51\" width=\"76\" height=\"54\" rx=\"8\" fill=\"#E99435\"/><rect x=\"22\" y=\"45\" width=\"76\" height=\"54\" rx=\"8\" fill=\"#FFF2CB\"/><path fill=\"#FFF2CB\" d=\"M22 47 60 17 98 47V59H22Z\"/><path d=\"M15 54 60 17 105 54\" fill=\"none\" stroke=\"#315F49\" stroke-width=\"15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M15 49 60 12 105 49\" fill=\"none\" stroke=\"#50BF90\" stroke-width=\"13\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"35\" y=\"64\" width=\"25\" height=\"36\" rx=\"5\" fill=\"#315F49\"/><circle cx=\"53\" cy=\"83\" r=\"3\" fill=\"#FFCA56\"/><rect x=\"68\" y=\"63\" width=\"19\" height=\"19\" rx=\"4\" fill=\"#6ABBE4\"/><path fill=\"#E3F6FF\" d=\"M69 74 79 64H85L69 80Z\"/></g><g transform=\"translate(145 40) scale(0.74) rotate(5 60 60)\"><path fill=\"#315F49\" d=\"M60 77Q9 79 11 34Q53 33 60 77\"/><path fill=\"#50BF90\" d=\"M59 77Q60 26 108 24Q108 72 59 77\"/><path fill=\"#95DB99\" d=\"M58 65Q32 38 54 9Q85 31 58 65\"/><path d=\"M60 74 88 46\" fill=\"none\" stroke=\"#258663\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path fill=\"#B74341\" d=\"M32 73H88L82 99Q81 106 74 106H46Q39 106 38 99Z\"/><path fill=\"#F46D59\" d=\"M32 73H88L83 94Q82 100 75 100H45Q38 100 37 94Z\"/><rect x=\"25\" y=\"68\" width=\"70\" height=\"13\" rx=\"5\" fill=\"#B74341\"/><rect x=\"25\" y=\"64\" width=\"70\" height=\"13\" rx=\"5\" fill=\"#FFB595\"/></g><g transform=\"translate(12 60) scale(0.65) rotate(22 60 60)\"><g transform=\"rotate(26 60 60)\"><rect x=\"50\" y=\"44\" width=\"20\" height=\"67\" rx=\"5\" fill=\"#A65632\"/><rect x=\"50\" y=\"40\" width=\"20\" height=\"67\" rx=\"5\" fill=\"#FFCA56\"/><rect x=\"64\" y=\"80\" width=\"17\" height=\"10\" rx=\"3\" fill=\"#E99435\"/><rect x=\"63\" y=\"96\" width=\"22\" height=\"11\" rx=\"3\" fill=\"#E99435\"/><circle cx=\"60\" cy=\"39\" r=\"28\" fill=\"#A65632\"/><circle cx=\"60\" cy=\"34\" r=\"28\" fill=\"#FFCA56\"/><circle cx=\"60\" cy=\"28\" r=\"11\" fill=\"#E99435\"/><circle cx=\"60\" cy=\"26\" r=\"8\" fill=\"#FFF2CB\"/><path d=\"M56 67v29\" fill=\"none\" stroke=\"#FFF2CB\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g></g><g transform=\"translate(176 24) scale(1)\"><path fill=\"#FFCA56\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g><g transform=\"translate(188 13) scale(0.5)\"><path fill=\"#50BF90\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g></svg>"
 ],
 [
  "scenes/week-ready",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 240 144\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"translate(32 7) scale(0.92) rotate(-15 60 60)\"><rect x=\"23\" y=\"23\" width=\"74\" height=\"86\" rx=\"11\" fill=\"#315F49\"/><rect x=\"23\" y=\"17\" width=\"74\" height=\"86\" rx=\"11\" fill=\"#50BF90\"/><rect x=\"30\" y=\"24\" width=\"60\" height=\"71\" rx=\"7\" fill=\"#FFFDF6\"/><rect x=\"42\" y=\"16\" width=\"36\" height=\"16\" rx=\"5\" fill=\"#A65632\"/><rect x=\"42\" y=\"12\" width=\"36\" height=\"16\" rx=\"5\" fill=\"#FFCA56\"/><path d=\"M39 49l4 4 8-9m-12 23 4 4 8-9\" fill=\"none\" stroke=\"#258663\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M61 49h18M61 67h16M40 84h37\" fill=\"none\" stroke=\"#A2BFB6\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g transform=\"translate(97 25) scale(0.94) rotate(10 60 60)\"><rect x=\"14\" y=\"29\" width=\"92\" height=\"75\" rx=\"13\" fill=\"#6955A5\"/><rect x=\"14\" y=\"23\" width=\"92\" height=\"75\" rx=\"13\" fill=\"#D9CEFF\"/><rect x=\"20\" y=\"29\" width=\"80\" height=\"62\" rx=\"8\" fill=\"#FFFDF6\"/><rect x=\"14\" y=\"21\" width=\"92\" height=\"26\" rx=\"9\" fill=\"#A490E5\"/><path d=\"M36 15v15m48-15v15\" fill=\"none\" stroke=\"#6955A5\" stroke-width=\"9\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M48 69l8 8 17-18\" fill=\"none\" stroke=\"#258663\" stroke-width=\"8\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g transform=\"translate(176 22) scale(1)\"><path fill=\"#FFCA56\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g><g transform=\"translate(188 11) scale(0.5)\"><path fill=\"#50BF90\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g><g transform=\"translate(28 95) scale(0.7)\"><path fill=\"#A490E5\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g></svg>"
 ],
 [
  "scenes/all-done",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 240 144\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"translate(51 5) scale(1.06) rotate(-7 60 60)\"><path d=\"M29 85v14m62-14v14\" fill=\"none\" stroke=\"#183F36\" stroke-width=\"9\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M24 61V34a11 11 0 0 1 22 0v3\" fill=\"none\" stroke=\"#33789D\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M39 37h14\" fill=\"none\" stroke=\"#6ABBE4\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path fill=\"#33789D\" d=\"M14 58H106Q102 95 80 95H40Q18 95 14 58\"/><path fill=\"#A9DFFA\" d=\"M14 55H106Q100 88 80 88H40Q20 88 14 55\"/><circle cx=\"75\" cy=\"45\" r=\"16\" fill=\"#6ABBE4\"/><circle cx=\"92\" cy=\"50\" r=\"10\" fill=\"#A9DFFA\"/><circle cx=\"52\" cy=\"52\" r=\"12\" fill=\"#A9DFFA\"/><circle cx=\"76\" cy=\"42\" r=\"10\" fill=\"#E3F6FF\"/><rect x=\"9\" y=\"54\" width=\"102\" height=\"12\" rx=\"6\" fill=\"#6ABBE4\"/><rect x=\"9\" y=\"50\" width=\"102\" height=\"12\" rx=\"6\" fill=\"#E3F6FF\"/><path d=\"M33 72q3 7 11 7\" fill=\"none\" stroke=\"#E3F6FF\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><g transform=\"translate(91 21) scale(0.9)\"><path fill=\"#FFCA56\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g></g><g transform=\"translate(137 54) scale(0.71) rotate(10 60 60)\"><circle cx=\"60\" cy=\"64\" r=\"46\" fill=\"#315F49\"/><circle cx=\"60\" cy=\"57\" r=\"46\" fill=\"#50BF90\"/><path d=\"M37 58l15 15 31-34\" fill=\"none\" stroke=\"#FFFDF6\" stroke-width=\"12\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g transform=\"translate(33 58) scale(1)\"><path fill=\"#FFCA56\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g><g transform=\"translate(45 47) scale(0.5)\"><path fill=\"#50BF90\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g><g transform=\"translate(185 33) scale(1)\"><path fill=\"#A490E5\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g></svg>"
 ],
 [
  "scenes/shopping-list",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 240 144\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"translate(58 3) scale(1.11) rotate(8 60 60)\"><g transform=\"rotate(-36 40 38)\"><rect x=\"24\" y=\"16\" width=\"28\" height=\"66\" rx=\"14\" fill=\"#E99435\"/><rect x=\"24\" y=\"10\" width=\"28\" height=\"66\" rx=\"14\" fill=\"#FFCA56\"/><path d=\"M27 28h11M27 40h11\" fill=\"none\" stroke=\"#FFF2CB\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g transform=\"translate(49 8) scale(.54)\"><path d=\"M61 46Q62 29 52 17\" fill=\"none\" stroke=\"#A65632\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path fill=\"#258663\" d=\"M62 35Q65 9 92 12Q91 36 62 35\"/><path fill=\"#B74341\" d=\"M60 42C5 17 12 106 46 106Q60 101 74 106C108 106 115 17 60 42\"/><path fill=\"#F46D59\" d=\"M60 38C5 13 12 99 46 99Q60 94 74 99C108 99 115 13 60 38\"/><path d=\"M33 60Q34 48 45 48\" fill=\"none\" stroke=\"#FFB595\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><path fill=\"#315F49\" d=\"M13 49H107L96 94Q94 102 85 102H35Q26 102 24 94Z\"/><path fill=\"#50BF90\" d=\"M13 49H107L96 87Q94 95 85 95H35Q26 95 24 87Z\"/><rect x=\"8\" y=\"47\" width=\"104\" height=\"14\" rx=\"6\" fill=\"#258663\"/><rect x=\"8\" y=\"43\" width=\"104\" height=\"14\" rx=\"6\" fill=\"#95DB99\"/><path d=\"M37 68l3 14m20-14v14m23-14-3 14\" fill=\"none\" stroke=\"#315F49\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g transform=\"translate(16 62) scale(0.6) rotate(-13 60 60)\"><path d=\"M61 46Q62 29 52 17\" fill=\"none\" stroke=\"#A65632\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path fill=\"#258663\" d=\"M62 35Q65 9 92 12Q91 36 62 35\"/><path fill=\"#B74341\" d=\"M60 42C5 17 12 106 46 106Q60 101 74 106C108 106 115 17 60 42\"/><path fill=\"#F46D59\" d=\"M60 38C5 13 12 99 46 99Q60 94 74 99C108 99 115 13 60 38\"/><path d=\"M33 60Q34 48 45 48\" fill=\"none\" stroke=\"#FFB595\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g transform=\"translate(189 46) scale(1)\"><path fill=\"#FFCA56\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g><g transform=\"translate(201 35) scale(0.5)\"><path fill=\"#50BF90\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g><g transform=\"translate(52 29) scale(0.9)\"><path fill=\"#A490E5\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g></svg>"
 ],
 [
  "scenes/settled",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 240 144\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"translate(57 2) scale(1.08) rotate(-10 60 60)\"><rect x=\"25\" y=\"19\" width=\"70\" height=\"86\" rx=\"7\" fill=\"#6955A5\"/><rect x=\"25\" y=\"13\" width=\"70\" height=\"86\" rx=\"7\" fill=\"#D9CEFF\"/><path fill=\"#F4F0FF\" d=\"M25 20Q25 13 32 13H88Q95 13 95 20V95L83 87 72 95 60 87 48 95 37 87 25 95Z\"/><path d=\"M39 30h22M39 46h42M39 58h19m18 0h5\" fill=\"none\" stroke=\"#A490E5\" stroke-width=\"6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M64 74h17\" fill=\"none\" stroke=\"#6955A5\" stroke-width=\"7\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g transform=\"translate(55 89) scale(1.06)\"><circle cx=\"0\" cy=\"4\" r=\"20\" fill=\"#A65632\"/><circle cx=\"0\" cy=\"0\" r=\"20\" fill=\"#FFCA56\"/><circle cx=\"0\" cy=\"0\" r=\"14\" fill=\"#E99435\"/><circle cx=\"0\" cy=\"0\" r=\"10\" fill=\"#FFCA56\"/><circle cx=\"0\" cy=\"0\" r=\"4\" fill=\"#FFF2CB\"/></g><g transform=\"translate(120 49) scale(0.76) rotate(8 60 60)\"><circle cx=\"60\" cy=\"64\" r=\"46\" fill=\"#315F49\"/><circle cx=\"60\" cy=\"57\" r=\"46\" fill=\"#50BF90\"/><path d=\"M37 58l15 15 31-34\" fill=\"none\" stroke=\"#FFFDF6\" stroke-width=\"12\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></g><g transform=\"translate(174 28) scale(1)\"><path fill=\"#FFCA56\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g><g transform=\"translate(186 17) scale(0.5)\"><path fill=\"#50BF90\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g></svg>"
 ],
 [
  "scenes/invited",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 240 144\" aria-hidden=\"true\" focusable=\"false\"><g transform=\"translate(50 6) scale(0.78) rotate(-15 60 60)\"><rect x=\"76\" y=\"21\" width=\"15\" height=\"31\" rx=\"4\" fill=\"#315F49\"/><rect x=\"22\" y=\"51\" width=\"76\" height=\"54\" rx=\"8\" fill=\"#E99435\"/><rect x=\"22\" y=\"45\" width=\"76\" height=\"54\" rx=\"8\" fill=\"#FFF2CB\"/><path fill=\"#FFF2CB\" d=\"M22 47 60 17 98 47V59H22Z\"/><path d=\"M15 54 60 17 105 54\" fill=\"none\" stroke=\"#315F49\" stroke-width=\"15\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M15 49 60 12 105 49\" fill=\"none\" stroke=\"#50BF90\" stroke-width=\"13\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><rect x=\"35\" y=\"64\" width=\"25\" height=\"36\" rx=\"5\" fill=\"#315F49\"/><circle cx=\"53\" cy=\"83\" r=\"3\" fill=\"#FFCA56\"/><rect x=\"68\" y=\"63\" width=\"19\" height=\"19\" rx=\"4\" fill=\"#6ABBE4\"/><path fill=\"#E3F6FF\" d=\"M69 74 79 64H85L69 80Z\"/></g><g transform=\"translate(76 20) scale(1) rotate(10 60 60)\"><rect x=\"12\" y=\"35\" width=\"96\" height=\"65\" rx=\"11\" fill=\"#A65632\"/><rect x=\"12\" y=\"29\" width=\"96\" height=\"65\" rx=\"11\" fill=\"#FFCA56\"/><path fill=\"#E99435\" d=\"M12 84 53 55H67L108 84Q107 94 97 94H23Q13 94 12 84\"/><path fill=\"#FFF2CB\" d=\"M13 35Q14 29 23 29H97Q106 29 107 35L66 64Q60 68 54 64Z\"/><circle cx=\"60\" cy=\"62\" r=\"13\" fill=\"#B74341\"/><circle cx=\"60\" cy=\"59\" r=\"13\" fill=\"#F46D59\"/><path fill=\"#FFFDF6\" d=\"M52 59 60 52 68 59V65H52Z\"/></g><g transform=\"translate(179 28) scale(1)\"><path fill=\"#FFCA56\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g><g transform=\"translate(191 17) scale(0.5)\"><path fill=\"#50BF90\" d=\"M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12\"/></g><path d=\"M30 78h23m-12 13h19\" fill=\"none\" stroke=\"#50BF90\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></svg>"
 ],
 [
  "ui/home",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M1.5 7 8 1.8 14.5 7V14H10V9H6V14H1.5Z\"/></g></svg>"
 ],
 [
  "ui/chores",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M1.5 4l1.6 1.6L6 2.4M9 4h5M1.5 11l1.6 1.6L6 9.4M9 11h5\"/></g></svg>"
 ],
 [
  "ui/payments",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 2.8h10q1.5 0 1.5 1.5v7.4q0 1.5-1.5 1.5H3q-1.5 0-1.5-1.5V4.3q0-1.5 1.5-1.5ZM2 6.3h12M4 10h3\"/></g></svg>"
 ],
 [
  "ui/shopping",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M1 2h2l1.6 8h8L14 4.5H4\"/><circle cx=\"6\" cy=\"13\" r=\"1.2\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"12\" cy=\"13\" r=\"1.2\" fill=\"currentColor\" stroke=\"none\"/></g></svg>"
 ],
 [
  "ui/more",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"3\" cy=\"8\" r=\"1.2\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"8\" cy=\"8\" r=\"1.2\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"13\" cy=\"8\" r=\"1.2\" fill=\"currentColor\" stroke=\"none\"/></g></svg>"
 ],
 [
  "ui/settings",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 4h2m4 0h6M2 12h6m4 0h2M8 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm4 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z\"/></g></svg>"
 ],
 [
  "ui/jar",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 1.5h8v3H4zM5 5Q2.5 6 2.5 8v4Q2.5 14.5 5 14.5h6q2.5 0 2.5-2.5V8q0-2-2.5-3M6 11h4\"/></g></svg>"
 ],
 [
  "ui/check",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2.5 8l3.5 3.5 7.5-8\"/></g></svg>"
 ],
 [
  "ui/close",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 3l10 10M3 13 13 3\"/></g></svg>"
 ],
 [
  "ui/plus",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 8h12M8 2v12\"/></g></svg>"
 ],
 [
  "ui/minus",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 8h12\"/></g></svg>"
 ],
 [
  "ui/left",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 3 5 8l5 5\"/></g></svg>"
 ],
 [
  "ui/right",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3l5 5-5 5\"/></g></svg>"
 ],
 [
  "ui/down",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 6l5 5 5-5\"/></g></svg>"
 ],
 [
  "ui/up",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 10l5-5 5 5\"/></g></svg>"
 ],
 [
  "ui/back",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 8H2m5-5L2 8l5 5\"/></g></svg>"
 ],
 [
  "ui/next",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 8h12M9 3l5 5-5 5\"/></g></svg>"
 ],
 [
  "ui/swap",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 5h12l-3-3M14 11H2l3 3\"/></g></svg>"
 ],
 [
  "ui/rotate",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 6A6.3 6.3 0 0 0 2 6m12-4v4h-4M2 10a6.3 6.3 0 0 0 12 0M2 14v-4h4\"/></g></svg>"
 ],
 [
  "ui/undo",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 2 2 6l4 4M2 6h7a4 4 0 0 1 0 8H7\"/></g></svg>"
 ],
 [
  "ui/calendar",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 3.5h12V14H2zM5 1.5v4m6-4v4M2 7.5h12\"/></g></svg>"
 ],
 [
  "ui/clock",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14.5 8a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM8 4v4l2.5 1.5\"/></g></svg>"
 ],
 [
  "ui/bell",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 12q2-2 2-6a4 4 0 0 1 8 0q0 4 2 6ZM7 14h2\"/></g></svg>"
 ],
 [
  "ui/person",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11 4.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM2.5 14c0-6 11-6 11 0\"/></g></svg>"
 ],
 [
  "ui/invite",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 5a2.8 2.8 0 1 1-5.6 0A2.8 2.8 0 1 1 8 5ZM1 14c0-5 8-5 8 0M12 6v5M9.5 8.5h5\"/></g></svg>"
 ],
 [
  "ui/mail",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M1.5 3h13v10h-13ZM2 4l6 5 6-5\"/></g></svg>"
 ],
 [
  "ui/away",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 5h12v8H2zM6 5V2h4v3M5 8v2m6-2v2\"/></g></svg>"
 ],
 [
  "ui/receipt",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 1.5h10v13l-2.5-2-2.5 2-2.5-2-2.5 2ZM6 5h4M6 8h2\"/></g></svg>"
 ],
 [
  "ui/split",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M7 2a6 6 0 1 0 7 7H7ZM10 1.5V6h4.5Q14 2 10 1.5Z\"/></g></svg>"
 ],
 [
  "ui/percent",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 13 13 3M6 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm8 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z\"/></g></svg>"
 ],
 [
  "ui/edit",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 14l1-4 8-8q1-1 2.5.5t.5 2.5l-8 8ZM9 4l3 3\"/></g></svg>"
 ],
 [
  "ui/delete",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 4h12M6 4V2h4v2M4 4l.5 10h7L12 4M8 7v4\"/></g></svg>"
 ],
 [
  "ui/copy",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 6h8v8H6ZM3 10H2V2h8v1\"/></g></svg>"
 ],
 [
  "ui/download",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 1.5v9M4.5 7 8 10.5 11.5 7M2 11v3h12v-3\"/></g></svg>"
 ],
 [
  "ui/search",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11.5 6.5a5 5 0 1 1-10 0 5 5 0 1 1 10 0Zm-1 4 4 4\"/></g></svg>"
 ],
 [
  "ui/moon",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 9A6.3 6.3 0 1 1 7 2a5.5 5.5 0 0 0 7 7Z\"/></g></svg>"
 ],
 [
  "ui/sun",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8 1v1m0 12v1M1 8h1m12 0h1M3 3l1 1m8 8 1 1M3 13l1-1m8-8 1-1\"/></g></svg>"
 ],
 [
  "ui/system",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M1.5 2h13v9h-13ZM8 11v3m-3 0h6\"/></g></svg>"
 ],
 [
  "ui/trophy",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 2h8q0 8-4 8T4 2ZM4 3H1q0 4 4 4m7-4h3q0 4-4 4M8 10v4m-3 0h6\"/></g></svg>"
 ],
 [
  "ui/chat",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 2h12v9H7l-5 3ZM5 6.5h6\"/></g></svg>"
 ],
 [
  "ui/heart",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 14 2.5 8C-1 3 5 0 8 4c3-4 9-1 5.5 4Z\"/></g></svg>"
 ],
 [
  "ui/lock",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 7h10v7H3ZM5 7V5a3 3 0 1 1 6 0v2M8 10v1\"/></g></svg>"
 ],
 [
  "ui/logout",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M7 2H2v12h5m-1-6h8l-3-3m3 3-3 3\"/></g></svg>"
 ],
 [
  "ui/filter",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 3h12M4 8h8m-6 5h4\"/></g></svg>"
 ],
 [
  "ui/alert",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 1.5 15 14H1ZM8 6v3\"/><circle cx=\"8\" cy=\"11.5\" r=\"0.85\" fill=\"currentColor\" stroke=\"none\"/></g></svg>"
 ],
 [
  "ui/list",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 3h1m3 0h8M2 8h1m3 0h8M2 13h1m3 0h8\"/></g></svg>"
 ],
 [
  "ui/basket",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M1 6h14l-2 7H3ZM4 6l3-4m5 4L9 2M6 9v1m4-1v1\"/></g></svg>"
 ],
 [
  "ui/pin",
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 2h6l-1 4 3 4H3l3-4ZM8 10v4\"/></g></svg>"
 ]
])
export const icon = name => shapes.get('ui/' + name) ?? ''
export const art = name => shapes.get('art/' + name) ?? ''
export const scene = name => shapes.get('scenes/' + name) ?? ''
export const expenseArt = category => art(new Map([['Groceries','groceries'],['Furniture','sofa'],['Electricity','bulb'],['Rent','house'],['Other','card']]).get(category) ?? 'card')
