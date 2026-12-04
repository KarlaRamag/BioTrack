-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: biotrack_db
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `areas_hospitalarias`
--

DROP TABLE IF EXISTS `areas_hospitalarias`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `areas_hospitalarias` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `piso` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Planta Baja',
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `areas_hospitalarias`
--

LOCK TABLES `areas_hospitalarias` WRITE;
/*!40000 ALTER TABLE `areas_hospitalarias` DISABLE KEYS */;
INSERT INTO `areas_hospitalarias` VALUES (1,'Unidad de Cuidados Intensivos (UCI)','Piso 2'),(2,'Urgencias y Choque','Planta Baja'),(3,'Quir√≥fano Central','Piso 1'),(4,'Laboratorio de Ingenier√≠a Biom√©dica','S√≥tano 1');
/*!40000 ALTER TABLE `areas_hospitalarias` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `equipos_biomedicos`
--

DROP TABLE IF EXISTS `equipos_biomedicos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `equipos_biomedicos` (
  `clave` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nombre` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `marca_modelo` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `clase_riesgo` enum('Clase I','Clase II','Clase III') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Clase II',
  `estado` enum('Operativo','Mantenimiento','Baja') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Operativo',
  `costo_equipo` decimal(10,2) NOT NULL DEFAULT '0.00',
  `area_id` int NOT NULL,
  `actualizado_ts` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `ingeniero_responsable_id` int DEFAULT NULL,
  `ingeniero_suplente_id` int DEFAULT NULL,
  PRIMARY KEY (`clave`),
  KEY `fk_equipo_area` (`area_id`),
  KEY `fk_eq_titular` (`ingeniero_responsable_id`),
  KEY `fk_eq_suplente` (`ingeniero_suplente_id`),
  CONSTRAINT `fk_eq_suplente` FOREIGN KEY (`ingeniero_suplente_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_eq_titular` FOREIGN KEY (`ingeniero_responsable_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_equipo_area` FOREIGN KEY (`area_id`) REFERENCES `areas_hospitalarias` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `equipos_biomedicos`
--

LOCK TABLES `equipos_biomedicos` WRITE;
/*!40000 ALTER TABLE `equipos_biomedicos` DISABLE KEYS */;
INSERT INTO `equipos_biomedicos` VALUES ('ANA-13','Analizador de Seguridad El√©ctrica','Fluke ESA615','Clase I','Operativo',142000.00,4,'2026-11-30 18:06:56',NULL,NULL),('DEF-01','Desfibrilador Bif√°sico','Zoll R Series','Clase III','Operativo',145000.00,1,'2026-11-30 18:23:14',2,NULL),('DES-14','Desfibrilador DEA','Philips HeartStart FRx','Clase III','Operativo',42000.00,2,'2026-12-04 22:19:40',5,4),('ECG-05','Electrocardi√≥grafo 12 Canales','GE MAC 2000','Clase II','Operativo',68500.00,2,'2026-12-04 05:53:04',2,NULL),('INC-07','Incubadora Neonatal','Dr√§ger Isolette C2000','Clase III','Operativo',215000.00,1,'2026-11-30 18:23:14',4,NULL),('INF-06','Bomba de Infusi√≥n Jeringa','Fresenius Injectomat','Clase II','Operativo',31200.00,1,'2026-11-30 18:23:14',5,NULL),('MON-02','Monitor Multipar√°metro','Philips IntelliVue MX450','Clase II','Operativo',98000.00,2,'2026-11-30 18:23:14',2,NULL),('SIM-12','Simulador de Signos Vitales','Fluke ProSim 8','Clase I','Mantenimiento',185000.00,4,'2026-12-04 05:43:46',4,2),('VEN-03','Ventilador Mec√°nico','Dr√§ger Evita V300','Clase III','Operativo',320000.00,1,'2026-11-30 18:23:14',4,NULL);
/*!40000 ALTER TABLE `equipos_biomedicos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `mantenimientos`
--

DROP TABLE IF EXISTS `mantenimientos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `mantenimientos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `equipo_clave` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ingeniero_id` int NOT NULL,
  `tipo` enum('Preventivo','Correctivo','Calibracion') COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `costo_servicio` decimal(10,2) NOT NULL DEFAULT '0.00',
  `pdf_nombre` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `pdf_ruta` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `pdf_archivo` longblob,
  `fecha_registro_ts` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_mant_equipo` (`equipo_clave`),
  KEY `fk_mant_ingeniero` (`ingeniero_id`),
  CONSTRAINT `fk_mant_equipo` FOREIGN KEY (`equipo_clave`) REFERENCES `equipos_biomedicos` (`clave`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_mant_ingeniero` FOREIGN KEY (`ingeniero_id`) REFERENCES `usuarios` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `mantenimientos`
--

LOCK TABLES `mantenimientos` WRITE;
/*!40000 ALTER TABLE `mantenimientos` DISABLE KEYS */;
INSERT INTO `mantenimientos` VALUES (1,'MON-02',2,'Correctivo','Cambio de panel LCD',4500.00,'Certificado_Calibracion_MON02.pdf','uploads\\pdfs\\1796008626685_Certificado_Calibracion_MON02.pdf',_binary '%PDF-1.3\n%ìåãû ReportLab Generated PDF document http://www.reportlab.com\n1 0 obj\n<<\n/F1 2 0 R /F2 3 0 R\n>>\nendobj\n2 0 obj\n<<\n/BaseFont /Helvetica /Encoding /WinAnsiEncoding /Name /F1 /Subtype /Type1 /Type /Font\n>>\nendobj\n3 0 obj\n<<\n/BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding /Name /F2 /Subtype /Type1 /Type /Font\n>>\nendobj\n4 0 obj\n<<\n/Contents 8 0 R /MediaBox [ 0 0 612 792 ] /Parent 7 0 R /Resources <<\n/Font 1 0 R /ProcSet [ /PDF /Text /ImageB /ImageC /ImageI ]\n>> /Rotate 0 /Trans <<\n\n>> \n  /Type /Page\n>>\nendobj\n5 0 obj\n<<\n/PageMode /UseNone /Pages 7 0 R /Type /Catalog\n>>\nendobj\n6 0 obj\n<<\n/Author (anonymous) /CreationDate (D:20261130025523+00\'00\') /Creator (ReportLab PDF Library - www.reportlab.com) /Keywords () /ModDate (D:20261130025523+00\'00\') /Producer (ReportLab PDF Library - www.reportlab.com) \n  /Subject (unspecified) /Title (untitled) /Trapped /False\n>>\nendobj\n7 0 obj\n<<\n/Count 1 /Kids [ 4 0 R ] /Type /Pages\n>>\nendobj\n8 0 obj\n<<\n/Filter [ /ASCII85Decode /FlateDecode ] /Length 891\n>>\nstream\nGat$u>Aoub\'RoMS3%pJa9kc>k?8PA#KXRgNa9\\1lM&-u`e=FG*5dX;`nN/))9/\"[r+be\"ikI[9p!X:iaqooIu;$)Mc\"GdB+2%]Z#L1C?OZIc4J5hp8UjM:]&:APU+!CrFV8HJ^`0M5g#^P!d*6(EU@U$msc(^JuGPAl2I_UL?C)>o\"RE5%:KYr@DFP$3P68W9,DOPE1nnIZWVOUg\'uKktRea/l#8T`lqc#s!XB>d9GJQ!028_&)rRnr+d!$X$QDT`WMBaV5IoR&)G\"Set:Sj)\"]$=?N&AME+m?>dpUt)d+Bj!FoG;ZK;U\'9:-n*P4MA=^0@@JD[QAnY1Z;\")KersjXElug!DFFf%`H)RbcZTY2tr*/kb%l\"k-L/*%af8RhVr$\'\';,Xn>aLf%24>CCDfg\\gQ&PNZse0T;p-;@;=J>7.VVXR@B%WON7/^5_7u+V==W.!$]:H_6uQd#fNH]aFs\"*Br#,[\\G\\XciWFa,?eLLq6M@qi,oe*TrHuA1uZdS)QR$cE;\"O4Qo@\'3[VKrh3+&>=)FaIl#n@Gp0#f-!GD%c3hNe\'A8ZKiEq>G[6?]m>:t!#5_AnD<)O;&&BU(=UU7:.]2^[F-QM=*,P<!9*[0K!o?&\"7Q=S`I3`Ec)#U+2_j`R9Ll3`<&RiM6<hO12B;5@(KhG[&A(1^T%Ym;5]EuM?Z!W%*]ih;_<ik_QRn;G?)!@>Oe2O\'L/llo.3-\'A)9fcG]\'iYq3>aAP`B&2[U^\'=eBW5uU8^S4FeqWOr9j35^&?uK]pgN#3Ic*QhuJOE:T<pF[Zi9N.g7p%m1:jq]HEY3l+0/[AXqCfXg=c<jWoiA=,kFj[^=k<4;YU=+/YoS?BfI\\[rSD#DBF8;<BT4^+>Ls)O-ETe/?f_Z\'?30e[~>endstream\nendobj\nxref\n0 9\n0000000000 65535 f \n0000000073 00000 n \n0000000114 00000 n \n0000000221 00000 n \n0000000333 00000 n \n0000000526 00000 n \n0000000594 00000 n \n0000000890 00000 n \n0000000949 00000 n \ntrailer\n<<\n/ID \n[<0a9b8a8419e3b265065673f680b6fcd7><0a9b8a8419e3b265065673f680b6fcd7>]\n% ReportLab generated PDF document -- digest (http://www.reportlab.com)\n\n/Info 6 0 R\n/Root 5 0 R\n/Size 9\n>>\nstartxref\n1930\n%%EOF\n','2026-11-30 03:17:06'),(3,'INC-07',4,'Correctivo','Cambio de bateria',3000.00,'Certificado_SIM-12_IngValeria.pdf','uploads\\pdfs\\1796363123686_Certificado_SIM-12_IngValeria.pdf',_binary '%PDF-1.3\n%ˇˇˇˇ\n7 0 obj\n<<\n/Type /Page\n/Parent 1 0 R\n/MediaBox [0 0 612 792]\n/Contents 5 0 R\n/Resources 6 0 R\n/UserUnit 1\n>>\nendobj\n6 0 obj\n<<\n/ProcSet [/PDF /Text /ImageB /ImageC /ImageI]\n/Font <<\n/F2 8 0 R\n/F1 9 0 R\n>>\n/ColorSpace <<\n>>\n>>\nendobj\n5 0 obj\n<<\n/Length 2409\n/Filter /FlateDecode\n>>\nstream\nxú\’Z…é\‹\»Ω\◊W\‰à+h\ÙA\„\¡Ä-\›$.∞…Ä=Ä\Á\˜çà$Y\…*V/ö\È)YçHv\'˘^,/3\'Hê\ﬁ\Â\…\n¶\·\Î\…\Ô5c*í˛3ù~¯\›\Ù\ﬂ\”_ˇ¯>\r?ù†¶LÜ\¬rQ∞ûtôJT0ã\ˆJ	:4êæG,ú≥)•üÜù\Êã\˜\Â\‰ˇ˘O˛}\ Wñºˇ∏<Ãâ%óN9}¸z˙\·ò\“\«˘\Ù∑F.<?&Ü\Ù ,»π^3\Ò\Á\«Oˇt˙˝\«\”_Æ&\"¶\‹⁄ò†≥›ºteôZL\Ò≈∂t¨π\ZõSÜNsôE\‡1et≥\‡c¢∞|{\ƒ#O˛ ¶1#¯.<±˘œ∏∞#g&Ü1ûë\ﬂ?¶\‚Ø+˛w\»cä\˜\Œ<\Ã∂å\Íy\‡\“~xp{∏∏o˙\Ì\ÂF–©&\Ïz\\-Øã¶aO\·ô>\’y\∆Ldµv≥\nG!.<\‚HôGR*D$§;+üµÜ:-\…H:°~]ñ≤X#:j1\“2ìNnëÑED8\«ggBBR®\–\'bb˙DH¡\‡1ë§út\ƒig8áúJzƒ§|¡#g\rµîasT\Ó|H§_J\Ãg¸\'\÷eÄíTJá¥-\Ë\n\Î\›\‚qa≠Äd\0\œ\À}qîmÄ¶¿\\a‹±∂å\ƒÆq$±∞â8W^dfÜ\¬ƒè>Iyt/7Nrá_¸I–≠æ_Ω\Ùˇd‘ÆG\0–§ú7\ƒ\Á\r\Ò¢è\… =h\÷Aã≤f]\Ü`<%ù\‘ˇüîUt6P1|\Ùw<h6\÷b∫åe%ùuR≠Dgˇ\Õw(\ÈA\«\Ó/#\„)\Î\‰É¥\◊\Ÿ\»@ãqòícX\ˆaE\Áà2¬ÑN≥˙7;\ıv^J\Ÿ }=âî∏˙r•ésè\÷\«QKŸ®ì\ﬁ?∫\‹\ˆi8˘Å\≈Kî\Û:™yeI˛fˇw\è˘≈ó\˜\Î\Î¸û•\Ìw`i8±ƒáæ‘ãÕÄ\Ûÿ∞Æ\⁄?ú˛qê≤\'§\ÁÑrô\Z¸öÅ?~8Ag\Îà˙õ	∫æ•±\Ù\Òh\œmM~¸\Û\È}µí &<`,\ﬁ=As≤\Û\Œv≤_ñq•O\nz\Œb\ÿd1\ Èñ∏]úŒû±Œ¥ø$s¸F%~âº3{X\˜\ŒY\Û\‹8¯ª¸\r\Ûì<¶}R:ö<t≤wæp\÷b\÷e+\Î¨Àñ∫\…˘\Ú\Ë1\Ô¡48DÂ¢ã3¸©N\\s:y*yb\Z˚8\Ï0I\–¡n(˛,\Ô+ïl/\nIz1ï|ûJõT\Ô\Âi\"|\∆’ûëUkT<GK\Òª©∞psæ´õY‡¶õ∑iJ\Ó	i¡c?ãe-˚¥:Nûc\‹\Î\ﬂÄ[\√w\0÷¢cMç&\ÓeeOÅ+\'\„Á¶ìg;Ø%<ƒànYOå\Ó\n˚\€\ÀAa!\«r,¿ö˙\◊D∏\ﬂX9G®=\ µD\”\…‹ì\0x#–åµ\ÚR≥_≠ìŒé#æ\n\‡ç\‡¢:ò\Ë\Á\≈x=\Í\\©Å@˝]!~\√\·Bµ¶}ókæ\Ù0S*KU‘º3v\‘£\È˛hø\·-ë\Ó\Îå(f\Ùò¢ù∂î\’{º¡ª\∆88ÉgP\—PÆÉª\Á÷Ä?\‹6\Û±∂=[É4_t3\ÁM-ñ§¨\Ëì\Ù0ç\ZÇ\…\ÀU∑áK\Ór±k{.ìgF¿^hÆ}rs(\ﬂA\ 0®ZH\Ÿ˙)\"\À\Õ8Dg\Ô\®˘\÷\˛ÃºçòŒÆ\„ñOão™£∞$\Ê\“e8Kby	\'xn©Œ≤›™lÆI‘õ#ó\ÚV\Â1\ıQ\€pïGn5`Wb\‡Hlg\—\Y≠e\Á2\Ô∑Ej\«\ ﬂëH,}b§„º≥b\ÿ5\Œ!_˙√•$Lø(°\"K[\Z\n\÷kb\Z\‹4Ç\…\›\ÍR∏◊ø:\Ò,\ËÖ\”\"\‹\ÓZ\‚W)ú&∑\'è,B\"<¨_©ˇ\Ã\ÓR\ÿ\Ëõ`\‰\Áä»µ\ÚP\ˆöÖ≤\·j¡œérµH-Ææú>H°\◊b|\ﬁ)*\‡b<^†J^\n*\ÂH\ˆ\ı\‰\Ì)Oî\Œ\Ì•\Í4F\„\È|ô≠Ø≠®\˜AñßY\◊\0˝D≠Mmë\‚rm@^æêno_∫L|aØWKF&kÉ≥z\Û1π\ˆ\Ò\…¸Lo\Ûv\"®Cˇ\ÿ\’QìNëè\ÛúkπáMã≥\◊8óâ<\›/¿ErqÅMÆì“∑l\‡ò\Ï\'ÇfrõyŸΩ9\‡\—˚\€!≤\\\Êp\Ë\ 5\‚\À%/Æ\‚\„Ø\«R¥ï•hwa©m\ŒxWP\Ÿ\ÁÖv≠™\œ\"πÅâ.]s’ºB©3®ö\ﬂ\ızë[æﬂì)á\”%\ﬂaúù\⁄\Î\\\Èt˘ßK\…7\ÁGk˛\Î˘\Ò&ñº\"X\Ú],˘(œê\˜%mZE\‚M@V/V\Ì)\0Gjá+∂M\Ê¨C\€p˙;\Ô	\Ë\√\Ÿ†39®\·≥pÆŸ∂Øÿ´^ç™7‘∫6s\Íp_Ñ∑\Û˘∂ ˘ˇ*ò¨¸1π–é˘S7MJ¥\ıö≠Y¡\Òîu8\«˚Zâ˘à)˚Æh\ËJQ|(\È0çÀñ\Î¸-%Z∂£\rZöáU/Rúﬂòö«é\Â\Z5\‹)õ\”ÿ£J[ìùS\Ó\Áå@àO«ò7ge;ï\Ô$Ôî≤Ú¶îª\\Ëhys\ıÇI,\Í\Í\‘\ÿ0®;óÇÿÇÉ(ª\\∆vD\‰†\Z¥∑ç€ùcx%Ö∞\–ÖŒüWæ\'cé]J°ãFÆ¶â\∆8\r$(5y˘)¢\ZÇ\ÓÀê\÷\Ù\◊3$rV-§\Íï\÷\‡\Œ\rÉ>8\“©s\€\n.∑∂\Ô•\Âxá®n£öhI\Òf->¢^|9±ù_W\\&kF\«\’\„ΩI\\l4c›∫j\ı\·\ÒéK\ZúÔÉÆ\Ï\ÿBá>\‡\"n∏,´+Êã∏\◊;\◊#ø%$\nIé\ı¨E#\≈\…\√F\Ì\ı£U\À\—\¬\ˆ†\ﬁ”á8g\Õ\·\≈F[¨áΩB¸ZÜ\ÌT9Ø\rEÑ\‚-\Ì±\∆ÁÑÄÎï†´\„8óã\ÛB\◊—çk|ú]D⁄ãA[Äç¢eóKØ\Œ>´U\◊\ÊoøÅQ%yπR\‰\›˚∂\Ó|\◊]\‰õMb†¯[\˜\≈9˝|\Í\≈\œ•Ø\'\‘z\Â…èx}*x~˙\Ô	v\“\0\∆9∞€õ\Óym<µ=\‹∂ähW2õ<\Ò!Oö\Û∂ù\¬Kí8W∞\Õ&\’\’L\Õ\…‹ñ´Oo_º\·RF\È®p8UJ◊üw¡˙ΩSø©Ør∫bß\‹\»MCV1_ó\rú\œ\◊k\À…∂àG\ÀRm\‚Ìåæt/IvÖ§\‰\„$qx¿\˜πµ`Í†®8ï‹°\ËÊÅ≠∂ü\’\≈\‚qQº¬Ø\”∆£˙</%\‚8Ö\‚\ˆxV)<\ ≈íÖw∂≥\ŸmX[∞˝°X=}≥\ËuMIπ\‚\‡j∏}ä≠‹≤ùå\Â√ïÿãuˇ0âmg\nendstream\nendobj\n11 0 obj\n(PDFKit)\nendobj\n12 0 obj\n(PDFKit)\nendobj\n13 0 obj\n(D:20261204054429Z)\nendobj\n10 0 obj\n<<\n/Producer 11 0 R\n/Creator 12 0 R\n/CreationDate 13 0 R\n>>\nendobj\n9 0 obj\n<<\n/Type /Font\n/BaseFont /Helvetica\n/Subtype /Type1\n/Encoding /WinAnsiEncoding\n>>\nendobj\n8 0 obj\n<<\n/Type /Font\n/BaseFont /Helvetica-Bold\n/Subtype /Type1\n/Encoding /WinAnsiEncoding\n>>\nendobj\n4 0 obj\n<<\n>>\nendobj\n3 0 obj\n<<\n/Type /Catalog\n/Pages 1 0 R\n/Names 2 0 R\n>>\nendobj\n1 0 obj\n<<\n/Type /Pages\n/Count 1\n/Kids [7 0 R]\n>>\nendobj\n2 0 obj\n<<\n/Dests <<\n  /Names [\n]\n>>\n>>\nendobj\nxref\n0 14\n0000000000 65535 f \n0000003174 00000 n \n0000003231 00000 n \n0000003112 00000 n \n0000003091 00000 n \n0000000248 00000 n \n0000000131 00000 n \n0000000015 00000 n \n0000002989 00000 n \n0000002892 00000 n \n0000002816 00000 n \n0000002730 00000 n \n0000002755 00000 n \n0000002780 00000 n \ntrailer\n<<\n/Size 14\n/Root 3 0 R\n/Info 10 0 R\n/ID [<dbb578c75bc01281ee531ec2044ba128> <dbb578c75bc01281ee531ec2044ba128>]\n>>\nstartxref\n3278\n%%EOF\n','2026-12-04 05:45:23'),(4,'ECG-05',2,'Correctivo','Cambio de cables y electrodos',4900.00,'Certificado_ECG-05_IngMendoza (1).pdf','uploads\\pdfs\\1796363584076_Certificado_ECG-05_IngMendoza__1_.pdf',_binary '%PDF-1.3\n%ˇˇˇˇ\n7 0 obj\n<<\n/Type /Page\n/Parent 1 0 R\n/MediaBox [0 0 612 792]\n/Contents 5 0 R\n/Resources 6 0 R\n/UserUnit 1\n>>\nendobj\n6 0 obj\n<<\n/ProcSet [/PDF /Text /ImageB /ImageC /ImageI]\n/Font <<\n/F2 8 0 R\n/F1 9 0 R\n>>\n/ColorSpace <<\n>>\n>>\nendobj\n5 0 obj\n<<\n/Length 2399\n/Filter /FlateDecode\n>>\nstream\nxú\’Z…éπΩ\◊W\îå5	4\Í†\Ò¯`¿ñnÜR.∞…Ä=Ä\Á\˜ç\ÊZïU›≠ôûí5\–(ì\›dÉ\Òbyåú Azó$+ò∫Ø\'◊å©H˙\œp˙\·w\√ˇ\Ÿ\r˝\„˚\‘˝tÇò2\n\»E¡ZN\–d(-P¡,\⁄*%h\–@\⁄I∞pŒ¶î~\Í˛u\Z/\÷\À\…ˇ\Ûü¸˚îØ$yˇq\ZÃâ%óF9}¸z˙\·ò\“\«\Ò\Ù∑\'F.<ûCz\‰\\üô¯\Û9¡\ﬂ\”\«?ù~ˇ\Ò\Ùó´çà)oeL\–\ÿn_Ñ	ö2m	-∂¯bY	\Z\÷\\Ö\Õ)C#ì∏\Ã\"pN]\∆,xNí/C‹≥\\‡±ç¡\Á p\·Å\Õ∆ÖE∞\Î9#0q\◊\ı1F˛~N≈ó+æé+\‰úb›ë;Ÿ¶Y-èB\\∂\Ó\\.Æ¡õz{˘Å°6f\…õ\ÁC\À\Û°i\»Sx§Ouü±ô•]§BW±aO@Ç=	)µÑƒ§;)üìÜ®—íå§j\Ác)ì4¢Ω#-#\È\‡IHDÑ#eB		I±C†BüH\È1µ\ÁDíûp\–áùP\‡r(\Èí\Úé5¥Öò[\Â\ŒÅÅ\ÙKÅ˘å˛ƒö¨PíJiêñù\Õzwx\\X´A2áè\”{q+[ö\¬\Ê\n\„µ•\'pÜà[≤õHÁåãÃå¿\¬]Wò¯\Ò¡ªêG\◊\ÚFIÆ\ã?	öY\˜≥ñ^¢üå⁄¥\0öî\Ûb\Òy±x\—s2HOöµ”¢¨Y\'{C0äí\Íˇ\œ\ *:\Z®û}ç\'\Õ\∆ZLßπå†§£™’Å\Ë\Ëø˘%=i\”}!12≤>\…A[ç¥á(9¶eüVt/#L§Tˇf\ÏiØU°î\r\“◊ìHâß/\'Qj8∑hmàZ\ Fç¥˛\—\ÈµM\›…ü,fX¢ú\ÁYõ(K\Úï˝\ﬂ\Œ?\Ê_N\‹\Œ\À˘;\Àv∂øÅ•\Ó\ƒ˙R÷π!]ïø;˝\„\ @\ ê Ö\…TÁ∑ô¯\„á46œ®øô†i∑0ñ6Ü\ˆ\ÿ\÷\Ù\·\«?ü\ﬁWY!	b\¬CGvÄ\‚\›öÉùw≤ì˝≤à+mR\–5ä\·&äQvO7˘\Ì\‚p\ˆàµ\¬˛\Ã\Ò¯%\‚\Œ(‰±áã\„B\Ê8\◊wæñØ0\ﬁ\≈1\ÌÉ2\–\—Ê°ëΩ\⁄\Öª≥&[ôw]ñ\–Méó≥˚º\'\”¿X\0ïãN\ \Q,∞\Êp\ÚPrg{?\Ïfí†Å\›.P|,\Ô3ïl/rIz±ïº\Ÿ\ &®>J\”D¯å™=\"´VØ∏zK\Ò∑°:∞Ps~®öY‡∂ö\Ám\‘\Ù≠<“®è5-ñM¥Ñ\˜≥\’~\(\„zˇLx+¯ŒÑµSQ26\‘\—M\ƒ–ÖI≠Ü\Ã5tÆA!:\‡jD\≈\Ë°∏}01ö\„`¶d`N\Ê˝<\ﬁ\ÙoO\œ9bB≠W˙\»+6U\Õ#°Ä7úN_≥!O;k\"fQF\È\Ë~^ª\Ôx\√\—X$‘ΩG^ä»ã5<‘∏o®Z®f∂\Ôrçö\Ójäg¶Ç*j^é≤\√˛ço\Á74OÄ†%Ç~\›≈é\Œ)2q\—a	\\≠{\Z|hÄcW”π\Î\r^\‡∫<xxÑ\r√ác7#\Óm÷≥\«\⁄	µïéá6A¿V¿7Ss≥sY?i~\‹i8ná\Áì\√±µRmß\Êa-\Íl?&ìzLèG»ç#™\€\·>v\‚`˛§\˜´\Ù7%2Xsi2¨úTûêåkM#∞\Úf3µ8G.ØNúKõiåsj˝\Á ïü∏U]±q=±≠¨›≥d\«Ne^\ä‘íëø#ñV\⁄\ƒH\«.6[\'ª|©\Árºl\'*Rd™ÉBz\r’á7Ö`rµzV\Í\ıØ<\n\÷\»Y&\Új≠I_E1ö\‹\ﬁ<≤âp7•˛{∞ªKf°\›¯?8ß$ÆKˇ≤\'≠(®/\◊v[a ßk\‘\‚\È\À\È\√yÕÜ\Á•ŒÜ\„ÖU\…çÇJ9\‚]=nz¥•µæS˙®¸<\ÎÇ\Ájk-Ëâ∫\ﬂ\”h\÷\Ÿ\'F_ˇÜ‘ö∏∞à	Ø9Hó∑-M&æê\◊#ìπl¿Q=¿ÑÆIy|2?SPº\È¶¨jqÖ¡X\‰1\◊L7u≈ûdú6r?Iáãx\‚ó\\\«§oπA1\Ÿoõ\…[\ﬂ\Ã\”\ı\…é&≥ø\Ì\"\ÀeÿÜ¶\\[|π\ƒ≈ï¸\ıPä6£\Ì!(µ£\€O\»+˙<«ù≠ô¸2\´ñ™ïtvrìZçj\Ûª®c¨≤\‡˝ëH9\‹.˘\‡,¡®≠\ˆÅï\ˆÄøü=æ9>∂\‚øob¡ígñ¸ñ|g\»oG∂ï•]\\U\Ûö\ÛéGh7W\‹\÷w£v\€Z\œ\◊|§A\Ó>:;Ä\Y8◊ç,\˜G\ÏYØF÷´\√˛)k\˜X\ﬂ\Ó\Á\€\"Ä\‰ˇ´`2\„\«\‰!¯A;\∆OΩµ\‹@bõØ\Ÿ\∆J©Æ˛æfb>c\»~-Y\…Zw®J\⁄\r˝t\Á9~Käñ\Ì(EÉ-\ÃC*É—ºo\Õc\≈r\ı\ZÆîEi\Ï^eõì≠!\˜svZ\Ô˚ò7G\Âv+\ﬂI\‹)e\∆M)¡\r\–\—\ÒNl¨I\Í7+˝ÊÜø\“˘≤ò\Ï\ˆái\◊dºq1®:\Ì~∫\·\€5ºBX\Ë\0B\Î\Áïâòcï\÷{ûà\’4P\Ì8ÇRÉó∑\ÒT\ÙXÑlE=B\"f\’D™>y∑7.¥1\‡ñ.Hç\ÀVpzµ©øBî¶˛\nQ]fm–íbe->£>|9±≠\Àß\…6≥\„çjÖDmã\0õπ.]ï˙∞ø\‚\∆\rv–î\ÈZ\Ë∞\„.¸Ü3±zqb~à{äs\Óπ¯-MB!°\–\ÂXõ6dP¥˛m^\Ômöz˚∂ùr\˜ª(\‹\Œ6›Én±v[˘5uf\ÌX9\œ\rEÑbïm_\·sD¿\ıI\–U?\¬\Â\·ºPut|\Ò\"≥ùD⁄ìAãÉç§eKØö¸é\Ë\ÈZ\Ô˘¯JøW\‚]ÆxwWx\–Uû\«=\ıÕ∫0\˜[o\‹ps˙˘‘ä\˜Â§Ø\'\‘˙\‰\Òéx\\G\„{\Z∂\∆9]\»\—{u˚j\„\Œ]¿s\◊&¢M\…lÇ∑?\·r\\ÆKxäk∫∫\Ù\Ï‹±\‘\0\Ã\€\‹\Ù˛]\≈^eîÜ\nxóei\⁄b3⁄Ω:ø\≈F_•t\≈FπêõÇ\ÃÃΩN∑%80Æ\œs}\…61E\”Q\\uõ‹∏Å\\˙˚á!ª¨Q\ÚqD8lß}÷¥©Å¢\ﬁ\ﬁ)πA\—EK\"?™3\√˝Dx:_f\Î|\Íxû\Ú¡~∫5ò\Ï~•$‹•≈ëÖvñN\Ë≠õl˚3B±hàö…πM˛8\€¡\’t«ú˙\⁄\›\⁄Kzp{f\Ói\ÀO\nendstream\nendobj\n11 0 obj\n(PDFKit)\nendobj\n12 0 obj\n(PDFKit)\nendobj\n13 0 obj\n(D:20261204055248Z)\nendobj\n10 0 obj\n<<\n/Producer 11 0 R\n/Creator 12 0 R\n/CreationDate 13 0 R\n>>\nendobj\n9 0 obj\n<<\n/Type /Font\n/BaseFont /Helvetica\n/Subtype /Type1\n/Encoding /WinAnsiEncoding\n>>\nendobj\n8 0 obj\n<<\n/Type /Font\n/BaseFont /Helvetica-Bold\n/Subtype /Type1\n/Encoding /WinAnsiEncoding\n>>\nendobj\n4 0 obj\n<<\n>>\nendobj\n3 0 obj\n<<\n/Type /Catalog\n/Pages 1 0 R\n/Names 2 0 R\n>>\nendobj\n1 0 obj\n<<\n/Type /Pages\n/Count 1\n/Kids [7 0 R]\n>>\nendobj\n2 0 obj\n<<\n/Dests <<\n  /Names [\n]\n>>\n>>\nendobj\nxref\n0 14\n0000000000 65535 f \n0000003164 00000 n \n0000003221 00000 n \n0000003102 00000 n \n0000003081 00000 n \n0000000248 00000 n \n0000000131 00000 n \n0000000015 00000 n \n0000002979 00000 n \n0000002882 00000 n \n0000002806 00000 n \n0000002720 00000 n \n0000002745 00000 n \n0000002770 00000 n \ntrailer\n<<\n/Size 14\n/Root 3 0 R\n/Info 10 0 R\n/ID [<b727ce7206c3f04c4d38cabb6d63f8a1> <b727ce7206c3f04c4d38cabb6d63f8a1>]\n>>\nstartxref\n3268\n%%EOF\n','2026-12-04 05:53:04');
/*!40000 ALTER TABLE `mantenimientos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `programacion_preventiva`
--

DROP TABLE IF EXISTS `programacion_preventiva`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `programacion_preventiva` (
  `id` int NOT NULL AUTO_INCREMENT,
  `equipo_clave` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `fecha_programada` date NOT NULL,
  `descripcion` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado_prog` enum('Pendiente','Completado') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Pendiente',
  PRIMARY KEY (`id`),
  KEY `fk_prog_equipo` (`equipo_clave`),
  CONSTRAINT `fk_prog_equipo` FOREIGN KEY (`equipo_clave`) REFERENCES `equipos_biomedicos` (`clave`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `programacion_preventiva`
--

LOCK TABLES `programacion_preventiva` WRITE;
/*!40000 ALTER TABLE `programacion_preventiva` DISABLE KEYS */;
INSERT INTO `programacion_preventiva` VALUES (7,'DEF-01','2026-11-30','Prueba de descarga a 200J y verificaci√≥n de palas','Pendiente'),(8,'MON-02','2026-12-03','Calibraci√≥n de m√≥dulos SpO2 y PANI','Pendiente'),(9,'VEN-03','2026-12-05','Reemplazo de filtros bacterianos y prueba de fugas','Pendiente'),(10,'INC-07','2026-12-10','Verificaci√≥n de sensores t√©rmicos y humedad neonatal','Pendiente'),(11,'ECG-05','2026-12-18','Revisi√≥n de cable troncal y calibraci√≥n 10 mm/mV','Pendiente');
/*!40000 ALTER TABLE `programacion_preventiva` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuarios`
--

DROP TABLE IF EXISTS `usuarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre_usuario` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `rol` enum('admin','ingeniero','clinico') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'clinico',
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre_usuario` (`nombre_usuario`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuarios`
--

LOCK TABLES `usuarios` WRITE;
/*!40000 ALTER TABLE `usuarios` DISABLE KEYS */;
INSERT INTO `usuarios` VALUES (1,'KarlaAdmin','$2b$10$GkZK1sbrirPKouk0AodouO.EDv0TrDkVpbKj6WGKv5iw5h4Z3bXiy','admin'),(2,'IngMendoza','$2b$10$GkZK1sbrirPKouk0AodouO.EDv0TrDkVpbKj6WGKv5iw5h4Z3bXiy','ingeniero'),(3,'EnfSofia','$2b$10$GkZK1sbrirPKouk0AodouO.EDv0TrDkVpbKj6WGKv5iw5h4Z3bXiy','clinico'),(4,'IngValeria','$2b$10$vd4zi4WA1JGJX0jJueGNgeC2GXAM3T5gdnzrLrjDO7UmfqzFYC/ym','ingeniero'),(5,'IngNavarro','$2b$10$vd4zi4WA1JGJX0jJueGNgeC2GXAM3T5gdnzrLrjDO7UmfqzFYC/ym','ingeniero'),(6,'DrRamirez','$2b$10$vd4zi4WA1JGJX0jJueGNgeC2GXAM3T5gdnzrLrjDO7UmfqzFYC/ym','clinico'),(7,'DraTorres','$2b$10$vd4zi4WA1JGJX0jJueGNgeC2GXAM3T5gdnzrLrjDO7UmfqzFYC/ym','clinico'),(8,'EnfCastillo','$2b$10$vd4zi4WA1JGJX0jJueGNgeC2GXAM3T5gdnzrLrjDO7UmfqzFYC/ym','clinico'),(9,'EnfMorales','$2b$10$vd4zi4WA1JGJX0jJueGNgeC2GXAM3T5gdnzrLrjDO7UmfqzFYC/ym','clinico');
/*!40000 ALTER TABLE `usuarios` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `vista_semaforo_equipos`
--

DROP TABLE IF EXISTS `vista_semaforo_equipos`;
/*!50001 DROP VIEW IF EXISTS `vista_semaforo_equipos`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vista_semaforo_equipos` AS SELECT 
 1 AS `clave`,
 1 AS `equipo`,
 1 AS `marca_modelo`,
 1 AS `clase_riesgo`,
 1 AS `estado`,
 1 AS `costo_equipo`,
 1 AS `ingeniero_responsable_id`,
 1 AS `ingeniero_titular`,
 1 AS `ingeniero_suplente_id`,
 1 AS `ingeniero_suplente`,
 1 AS `area`,
 1 AS `piso`,
 1 AS `actualizado_ts`,
 1 AS `total_servicios`,
 1 AS `gasto_acumulado`*/;
SET character_set_client = @saved_cs_client;

--
-- Final view structure for view `vista_semaforo_equipos`
--

/*!50001 DROP VIEW IF EXISTS `vista_semaforo_equipos`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = cp850 */;
/*!50001 SET character_set_results     = cp850 */;
/*!50001 SET collation_connection      = cp850_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`karlita`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `vista_semaforo_equipos` AS select `e`.`clave` AS `clave`,`e`.`nombre` AS `equipo`,`e`.`marca_modelo` AS `marca_modelo`,`e`.`clase_riesgo` AS `clase_riesgo`,`e`.`estado` AS `estado`,`e`.`costo_equipo` AS `costo_equipo`,`e`.`ingeniero_responsable_id` AS `ingeniero_responsable_id`,coalesce(`u1`.`nombre_usuario`,'Sin asignar') AS `ingeniero_titular`,`e`.`ingeniero_suplente_id` AS `ingeniero_suplente_id`,`u2`.`nombre_usuario` AS `ingeniero_suplente`,`a`.`nombre` AS `area`,`a`.`piso` AS `piso`,`e`.`actualizado_ts` AS `actualizado_ts`,(select count(0) from `mantenimientos` `m` where (`m`.`equipo_clave` = `e`.`clave`)) AS `total_servicios`,(select coalesce(sum(`m`.`costo_servicio`),0) from `mantenimientos` `m` where (`m`.`equipo_clave` = `e`.`clave`)) AS `gasto_acumulado` from (((`equipos_biomedicos` `e` join `areas_hospitalarias` `a` on((`e`.`area_id` = `a`.`id`))) left join `usuarios` `u1` on((`e`.`ingeniero_responsable_id` = `u1`.`id`))) left join `usuarios` `u2` on((`e`.`ingeniero_suplente_id` = `u2`.`id`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-04 14:25:36
