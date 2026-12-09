
/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
DROP TABLE IF EXISTS `activity_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `activity_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `action` enum('create','update','delete','view','login','logout','approve','reject') NOT NULL,
  `entity_type` varchar(255) NOT NULL,
  `entity_id` bigint(20) unsigned DEFAULT NULL,
  `changes` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`changes`)),
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `activity_logs_user_id_created_at_index` (`user_id`,`created_at`),
  KEY `activity_logs_entity_type_entity_id_index` (`entity_type`,`entity_id`),
  CONSTRAINT `activity_logs_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=216 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `activity_logs` WRITE;
/*!40000 ALTER TABLE `activity_logs` DISABLE KEYS */;
INSERT INTO `activity_logs` VALUES (1,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-IN) WindowsPowerShell/5.1.26100.9444','2026-10-21 07:28:56',NULL),(2,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36','2026-10-21 07:31:45',NULL),(3,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-10-21 07:38:38',NULL),(4,1,'logout','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36','2026-10-21 07:39:47',NULL),(5,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36','2026-10-21 07:43:06',NULL),(6,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-10-21 07:48:00',NULL),(7,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-10-29 03:32:24',NULL),(8,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-19 05:23:23',NULL),(9,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 05:29:19',NULL),(10,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 05:29:30',NULL),(11,NULL,'login','user',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 05:29:35',NULL),(12,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 05:30:23',NULL),(13,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 05:30:32',NULL),(14,NULL,'login','user',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 05:30:37',NULL),(15,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-19 05:35:00',NULL),(16,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 05:46:50',NULL),(17,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 05:46:59',NULL),(18,NULL,'login','user',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 05:47:03',NULL),(19,1,'logout','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-19 05:47:25',NULL),(20,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-19 05:57:08',NULL),(21,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 06:02:55',NULL),(22,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 06:03:02',NULL),(23,NULL,'login','user',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 06:03:07',NULL),(24,1,'logout','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-19 06:05:47',NULL),(25,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-19 06:10:28',NULL),(26,NULL,'login','user',2,'[]','127.0.0.1','curl/8.19.0','2026-11-19 06:10:28',NULL),(27,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-19 06:10:43',NULL),(28,NULL,'login','user',2,'[]','127.0.0.1','curl/8.19.0','2026-11-19 06:10:43',NULL),(29,NULL,'login','user',3,'[]','127.0.0.1','curl/8.19.0','2026-11-19 06:10:44',NULL),(30,2,'create','product_sale',1,'{\"amount\":\"200.00\"}','127.0.0.1','curl/8.19.0','2026-11-19 06:10:45',NULL),(31,1,'create','product_sale',2,'{\"amount\":\"350.00\"}','127.0.0.1','curl/8.19.0','2026-11-19 06:10:46',NULL),(32,1,'delete','product_sale',2,'{\"amount\":\"350.00\"}','127.0.0.1','curl/8.19.0','2026-11-19 06:10:48',NULL),(33,2,'delete','product_sale',1,'{\"amount\":\"200.00\"}','127.0.0.1','curl/8.19.0','2026-11-19 06:10:49',NULL),(34,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-19 06:15:22',NULL),(35,NULL,'login','user',2,'[]','127.0.0.1','curl/8.19.0','2026-11-19 06:15:23',NULL),(36,2,'create','product_sale',3,'{\"amount\":\"200.00\"}','127.0.0.1','curl/8.19.0','2026-11-19 06:15:23',NULL),(37,1,'create','product_sale',4,'{\"amount\":\"350.00\"}','127.0.0.1','curl/8.19.0','2026-11-19 06:15:24',NULL),(38,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 06:15:41',NULL),(39,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 06:15:50',NULL),(40,NULL,'login','user',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 06:15:56',NULL),(41,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 06:17:03',NULL),(42,NULL,'login','user',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 06:17:49',NULL),(43,NULL,'login','user',3,'[]','127.0.0.1','curl/8.19.0','2026-11-19 06:18:20',NULL),(44,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-19 06:21:48',NULL),(45,1,'create','allocation',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-19 06:22:26',NULL),(46,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 06:24:15',NULL),(47,1,'create','product_sale',5,'{\"amount\":\"90.00\"}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-19 06:25:40',NULL),(48,1,'update','delivery',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-19 06:25:51',NULL),(49,1,'update','delivery',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-19 06:28:00',NULL),(50,1,'delete','product_sale',4,'{\"amount\":\"350.00\"}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-19 06:28:44',NULL),(51,1,'create','product_sale',6,'{\"amount\":\"40.00\"}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-19 06:28:54',NULL),(52,1,'update','delivery',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-19 06:28:55',NULL),(53,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 06:30:33',NULL),(54,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-19 07:04:00',NULL),(55,NULL,'login','user',2,'[]','127.0.0.1','curl/8.19.0','2026-11-19 07:04:00',NULL),(56,1,'update','customer',1,'[]','127.0.0.1','curl/8.19.0','2026-11-19 07:04:01',NULL),(57,NULL,'login','user',2,'[]','127.0.0.1','curl/8.19.0','2026-11-19 07:04:09',NULL),(58,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 07:04:28',NULL),(59,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 07:04:33',NULL),(60,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-19 07:11:31',NULL),(61,1,'update','bill_email',0,'{\"month\":\"2026-11\",\"sent\":3}','127.0.0.1','curl/8.19.0','2026-11-19 07:11:36',NULL),(62,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-19 07:11:53',NULL),(63,1,'update','bill_email',0,'{\"month\":\"2026-11\",\"sent\":3}','127.0.0.1','curl/8.19.0','2026-11-19 07:11:54',NULL),(64,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 07:13:53',NULL),(65,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 07:14:42',NULL),(66,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 07:15:23',NULL),(67,1,'update','bill_email',0,'{\"month\":\"2026-11\",\"sent\":3}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-19 07:15:28',NULL),(68,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-21 01:05:29',NULL),(69,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-27 05:38:32',NULL),(70,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 05:53:35',NULL),(71,1,'create','allocation',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 05:58:58',NULL),(72,1,'update','delivery',4,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:02:48',NULL),(73,1,'create','product_sale',7,'{\"amount\":\"40.00\"}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:03:02',NULL),(74,1,'create','product_sale',8,'{\"amount\":\"40.00\"}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:03:11',NULL),(75,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-27 06:14:18',NULL),(76,1,'update','delivery_bulk',0,'{\"completed\":0,\"skipped\":3}','127.0.0.1','curl/8.19.0','2026-11-27 06:14:19',NULL),(78,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-27 06:14:56',NULL),(79,1,'update','delivery_bulk',0,'{\"completed\":0,\"skipped\":3}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:16:34',NULL),(80,1,'update','customer',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:17:00',NULL),(81,1,'update','customer',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:17:12',NULL),(82,1,'update','customer',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:17:18',NULL),(83,1,'update','delivery_bulk',0,'{\"completed\":3,\"skipped\":0}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:17:41',NULL),(84,1,'update','delivery',6,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:18:43',NULL),(85,1,'create','product_sale',9,'{\"amount\":\"40.00\"}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:18:54',NULL),(86,1,'create','product_sale',10,'{\"amount\":\"20.00\"}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:19:01',NULL),(87,1,'update','delivery',6,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:19:03',NULL),(88,1,'update','delivery',6,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:19:19',NULL),(89,1,'update','delivery',4,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:19:33',NULL),(90,1,'update','customer',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:23:09',NULL),(91,1,'update','customer',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:23:14',NULL),(92,1,'update','customer',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:24:36',NULL),(93,1,'create','allocation',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:33:50',NULL),(94,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-27 06:38:18',NULL),(95,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-27 06:38:39',NULL),(96,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-27 06:39:18',NULL),(97,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-27 06:39:45',NULL),(98,1,'update','delivery_bulk',0,'{\"completed\":3,\"skipped\":0}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:40:46',NULL),(99,1,'logout','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:42:32',NULL),(100,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 06:47:19',NULL),(101,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-27 06:52:00',NULL),(102,1,'update','profile',1,'[]','127.0.0.1','curl/8.19.0','2026-11-27 06:52:02',NULL),(103,1,'update','profile',1,'[]','127.0.0.1','curl/8.19.0','2026-11-27 06:52:10',NULL),(104,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-27 06:52:22',NULL),(105,1,'logout','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 07:13:00',NULL),(106,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 07:22:20',NULL),(107,1,'logout','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 07:39:24',NULL),(108,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 07:40:51',NULL),(109,1,'update','delivery',6,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 07:41:10',NULL),(110,1,'logout','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-27 07:42:00',NULL),(111,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-30 00:33:47',NULL),(112,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-30 01:03:50',NULL),(113,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 26_4_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158.0.8127.35 Mobile/15E148 Safari/604.1','2026-11-30 01:03:59',NULL),(114,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-30 01:07:15',NULL),(117,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 01:09:15',NULL),(118,1,'create','allocation_bulk',0,'{\"from\":\"2026-11-01\",\"to\":\"2026-11-30\",\"created\":27,\"skipped\":3}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-30 01:12:13',NULL),(119,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 01:21:34',NULL),(120,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 01:33:04',NULL),(121,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-11-30 03:59:21',NULL),(122,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 03:59:50',NULL),(123,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 04:00:49',NULL),(126,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 04:09:45',NULL),(127,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 04:10:43',NULL),(128,1,'update','delivery_bulk_edit',0,'{\"updated\":1}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-30 04:16:09',NULL),(129,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 04:19:49',NULL),(130,1,'update','delivery',27,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-30 04:23:18',NULL),(131,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 04:25:20',NULL),(132,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 04:26:38',NULL),(133,1,'update','delivery_bulk_edit',0,'{\"updated\":27}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-30 04:31:04',NULL),(134,2,'logout','user',2,'[]','127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 26_4_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158.0.8127.35 Mobile/15E148 Safari/604.1','2026-11-30 04:32:17',NULL),(135,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 26_4_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158.0.8127.35 Mobile/15E148 Safari/604.1','2026-11-30 04:32:21',NULL),(136,1,'update','delivery_bulk_edit',0,'{\"updated\":27}','127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 26_4_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158.0.8127.35 Mobile/15E148 Safari/604.1','2026-11-30 04:33:06',NULL),(137,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 04:40:23',NULL),(139,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 05:36:19',NULL),(140,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 05:37:07',NULL),(141,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 05:38:09',NULL),(142,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 05:39:01',NULL),(143,1,'update','delivery_bulk_edit',0,'{\"updated\":5}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-30 05:46:29',NULL),(144,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-11-30 07:15:52',NULL),(145,1,'logout','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-30 07:16:59',NULL),(146,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-11-30 07:17:02',NULL),(147,NULL,'login','user',2,'[]','127.0.0.1','curl/8.19.0','2026-12-03 01:45:53',NULL),(148,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 01:49:47',NULL),(149,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 01:50:12',NULL),(150,1,'create','allocation_bulk',0,'{\"from\":\"2026-12-01\",\"to\":\"2026-12-31\",\"created\":31,\"skipped\":0}','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 01:51:59',NULL),(151,1,'create','customer',4,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 02:00:19',NULL),(152,2,'logout','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 02:00:58',NULL),(153,NULL,'login','user',6,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 02:01:47',NULL),(154,6,'logout','user',6,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 02:03:51',NULL),(155,1,'create','employee',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 02:05:36',NULL),(156,1,'update','customer',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 02:06:40',NULL),(157,1,'update','customer',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 02:06:53',NULL),(158,1,'update','customer',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 02:07:00',NULL),(159,1,'update','customer',4,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 02:07:10',NULL),(160,1,'update','customer',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 02:07:19',NULL),(161,NULL,'login','user',7,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 02:11:15',NULL),(162,1,'create','allocation',65,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 02:11:42',NULL),(163,7,'logout','user',7,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 02:26:54',NULL),(164,NULL,'login','user',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-03 02:26:59',NULL),(165,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-03 04:31:14',NULL),(166,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-03 04:32:05',NULL),(167,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-03 04:32:53',NULL),(168,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-03 04:33:56',NULL),(169,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-03 04:39:35',NULL),(170,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-03 04:39:47',NULL),(171,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-03 06:19:26',NULL),(172,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-12-03 06:22:20',NULL),(173,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 26_4_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158.0.8127.86 Mobile/15E148 Safari/604.1','2026-12-03 06:23:24',NULL),(174,2,'logout','user',2,'[]','127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 26_4_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158.0.8127.86 Mobile/15E148 Safari/604.1','2026-12-03 06:23:38',NULL),(175,NULL,'login','user',3,'[]','127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 26_4_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158.0.8127.86 Mobile/15E148 Safari/604.1','2026-12-03 06:23:42',NULL),(176,NULL,'login','user',3,'[]','127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148','2026-12-03 06:27:34',NULL),(177,NULL,'login','user',3,'[]','127.0.0.1','Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148','2026-12-03 06:28:50',NULL),(178,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-03 07:03:28',NULL),(179,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-12-04 06:51:32',NULL),(180,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-04 07:12:34',NULL),(181,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-04 07:14:19',NULL),(182,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-04 07:26:32',NULL),(183,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-04 23:26:04',NULL),(184,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-12-04 23:26:24',NULL),(185,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-12-04 23:30:38',NULL),(186,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-05 00:29:55',NULL),(187,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-12-05 00:37:36',NULL),(188,NULL,'login','user',2,'[]','127.0.0.1','curl/8.19.0','2026-12-05 00:37:36',NULL),(189,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 00:38:25',NULL),(190,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 00:38:32',NULL),(191,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 04:01:36',NULL),(192,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 04:01:56',NULL),(193,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 04:03:17',NULL),(194,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 04:04:00',NULL),(195,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 04:05:12',NULL),(196,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 04:06:04',NULL),(197,NULL,'login','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-05 04:22:28',NULL),(198,2,'logout','user',2,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-05 04:26:21',NULL),(199,NULL,'login','user',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-05 04:26:25',NULL),(200,NULL,'login','user',3,'[]','127.0.0.1','curl/8.19.0','2026-12-05 04:30:07',NULL),(201,NULL,'login','user',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 04:31:51',NULL),(202,3,'logout','user',3,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-05 04:43:34',NULL),(203,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 04:48:24',NULL),(204,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 04:50:24',NULL),(205,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 04:51:16',NULL),(206,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 04:53:11',NULL),(207,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 04:54:11',NULL),(208,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 04:56:07',NULL),(209,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36','2026-12-05 04:57:51',NULL),(210,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-12-05 05:29:36',NULL),(211,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-12-09 02:33:05',NULL),(212,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-12-09 02:33:12',NULL),(213,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-12-09 02:36:43',NULL),(214,NULL,'login','user',1,'[]','127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-09 02:36:58',NULL),(215,NULL,'login','user',1,'[]','127.0.0.1','curl/8.19.0','2026-12-09 02:39:58',NULL);
/*!40000 ALTER TABLE `activity_logs` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `bills`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `bills` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `customer_id` bigint(20) unsigned NOT NULL,
  `billing_month` varchar(7) NOT NULL,
  `total_liters` decimal(10,2) NOT NULL DEFAULT 0.00,
  `cow_liters` decimal(10,2) NOT NULL DEFAULT 0.00,
  `buffalo_liters` decimal(10,2) NOT NULL DEFAULT 0.00,
  `rate_per_liter` decimal(8,2) NOT NULL,
  `cow_rate` decimal(8,2) NOT NULL DEFAULT 0.00,
  `buffalo_rate` decimal(8,2) NOT NULL DEFAULT 0.00,
  `subtotal` decimal(10,2) NOT NULL DEFAULT 0.00,
  `cow_subtotal` decimal(10,2) NOT NULL DEFAULT 0.00,
  `buffalo_subtotal` decimal(10,2) NOT NULL DEFAULT 0.00,
  `products_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `adjustments` decimal(10,2) NOT NULL DEFAULT 0.00,
  `total_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `previous_due` decimal(10,2) NOT NULL DEFAULT 0.00,
  `grand_total` decimal(10,2) NOT NULL DEFAULT 0.00,
  `paid_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `outstanding_balance` decimal(10,2) NOT NULL DEFAULT 0.00,
  `due_date` date DEFAULT NULL,
  `status` enum('draft','generated','sent','partially_paid','paid') NOT NULL DEFAULT 'draft',
  `notes` text DEFAULT NULL,
  `public_token` varchar(64) DEFAULT NULL,
  `emailed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `bills_customer_id_billing_month_unique` (`customer_id`,`billing_month`),
  UNIQUE KEY `bills_public_token_unique` (`public_token`),
  KEY `bills_billing_month_status_index` (`billing_month`,`status`),
  CONSTRAINT `bills_customer_id_foreign` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `bills` WRITE;
/*!40000 ALTER TABLE `bills` DISABLE KEYS */;
INSERT INTO `bills` VALUES (1,1,'2026-11',2.00,0.00,2.00,0.00,50.00,70.00,140.00,0.00,140.00,370.00,0.00,510.00,0.00,510.00,0.00,510.00,'2026-12-10','generated',NULL,'Eo5vQvURcvP2ZX9mvWot2JFsnNZqbDeTnCnzR5sZdsR4hNkm','2026-11-19 07:15:28','2026-11-19 06:10:29','2026-11-27 06:40:46',NULL),(2,2,'2026-11',30.00,29.00,1.00,0.00,50.00,70.00,1520.00,1450.00,70.00,40.00,0.00,1560.00,0.00,1560.00,0.00,1560.00,'2026-12-10','generated',NULL,'2ESP10KcuJpyjRxOPaOcfAmCGKObGWwZt2cSX92D13akt6d2','2026-11-19 07:15:28','2026-11-19 06:10:29','2026-11-30 04:33:06',NULL),(3,3,'2026-11',18.00,0.00,18.00,0.00,50.00,70.00,1260.00,0.00,1260.00,60.00,0.00,1320.00,0.00,1320.00,0.00,1320.00,'2026-12-10','generated',NULL,'TZgWRfBafNbudlHffJGgOuUXSijpitMrTjtZysnCuT2LttEk','2026-11-19 07:15:28','2026-11-19 06:10:29','2026-11-30 04:31:04',NULL);
/*!40000 ALTER TABLE `bills` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `customers` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `address` text DEFAULT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL,
  `location_url` varchar(500) DEFAULT NULL,
  `employee_id` bigint(20) unsigned DEFAULT NULL,
  `line_id` bigint(20) unsigned DEFAULT NULL,
  `sequence_no` smallint(5) unsigned DEFAULT NULL,
  `daily_liters` decimal(8,2) NOT NULL DEFAULT 1.00,
  `cow_liters` decimal(8,2) NOT NULL DEFAULT 0.00,
  `buffalo_liters` decimal(8,2) NOT NULL DEFAULT 0.00,
  `account_status` enum('active','inactive') NOT NULL DEFAULT 'active',
  `notes` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `customers_user_id_foreign` (`user_id`),
  KEY `customers_employee_id_foreign` (`employee_id`),
  KEY `customers_line_id_foreign` (`line_id`),
  CONSTRAINT `customers_employee_id_foreign` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL,
  CONSTRAINT `customers_line_id_foreign` FOREIGN KEY (`line_id`) REFERENCES `delivery_lines` (`id`) ON DELETE SET NULL,
  CONSTRAINT `customers_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `customers` WRITE;
/*!40000 ALTER TABLE `customers` DISABLE KEYS */;
INSERT INTO `customers` VALUES (1,3,'Sample Address, Pune',18.2101234,73.5701234,NULL,2,2,1,1.00,0.00,1.00,'active',NULL,'2026-10-21 07:27:32','2026-12-03 02:07:00',NULL),(2,4,'Sample Address, Pune',18.4446306,73.8483854,NULL,2,2,2,1.00,1.00,0.00,'active',NULL,'2026-10-21 07:27:32','2026-12-03 02:06:53',NULL),(3,5,'Sample Address, Pune',NULL,NULL,NULL,2,2,4,0.50,0.00,0.50,'active',NULL,'2026-10-21 07:27:33','2026-12-03 02:07:19',NULL),(4,6,'katraj',18.4631430,73.8483320,NULL,2,2,3,1.00,0.00,1.00,'active',NULL,'2026-12-03 02:00:19','2026-12-03 02:07:10',NULL);
/*!40000 ALTER TABLE `customers` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `deliveries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `deliveries` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `customer_id` bigint(20) unsigned NOT NULL,
  `employee_id` bigint(20) unsigned NOT NULL,
  `delivery_date` date NOT NULL,
  `allocated_liters` decimal(8,2) NOT NULL,
  `cow_liters` decimal(8,2) NOT NULL DEFAULT 0.00,
  `buffalo_liters` decimal(8,2) NOT NULL DEFAULT 0.00,
  `delivered_liters` decimal(8,2) DEFAULT NULL,
  `delivered_cow_liters` decimal(8,2) NOT NULL DEFAULT 0.00,
  `delivered_buffalo_liters` decimal(8,2) NOT NULL DEFAULT 0.00,
  `status` enum('pending','completed','failed','skipped') NOT NULL DEFAULT 'pending',
  `delivered_at` timestamp NULL DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `deliveries_delivery_date_status_index` (`delivery_date`,`status`),
  KEY `deliveries_customer_id_delivery_date_index` (`customer_id`,`delivery_date`),
  KEY `deliveries_employee_id_delivery_date_index` (`employee_id`,`delivery_date`),
  CONSTRAINT `deliveries_customer_id_foreign` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `deliveries_employee_id_foreign` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=194 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `deliveries` WRITE;
/*!40000 ALTER TABLE `deliveries` DISABLE KEYS */;
INSERT INTO `deliveries` VALUES (1,1,1,'2026-11-19',0.00,0.00,0.00,1.00,0.00,1.00,'completed','2026-11-19 06:25:51',NULL,'2026-11-19 06:22:26','2026-11-19 06:25:51',NULL),(2,2,1,'2026-11-19',0.00,0.00,0.00,1.00,0.00,1.00,'completed','2026-11-19 06:28:55',NULL,'2026-11-19 06:22:26','2026-11-19 06:28:55',NULL),(3,3,1,'2026-11-19',0.00,0.00,0.00,2.00,0.00,2.00,'completed','2026-11-19 06:28:00',NULL,'2026-11-19 06:22:26','2026-11-30 04:16:09',NULL),(4,1,1,'2026-11-27',1.00,0.00,1.00,1.00,0.00,1.00,'failed','2026-11-27 06:17:41',NULL,'2026-11-27 05:58:58','2026-11-27 06:19:33',NULL),(5,2,1,'2026-11-27',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-27 06:17:41',NULL,'2026-11-27 05:58:58','2026-11-27 06:17:41',NULL),(6,3,1,'2026-11-27',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-27 06:17:41','00','2026-11-27 05:58:58','2026-11-27 07:41:10',NULL),(7,1,1,'2026-11-26',1.00,0.00,1.00,1.00,0.00,1.00,'completed','2026-11-27 06:40:46',NULL,'2026-11-27 06:33:50','2026-11-27 06:40:46',NULL),(8,2,1,'2026-11-26',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-27 06:40:46',NULL,'2026-11-27 06:33:50','2026-11-27 06:40:46',NULL),(9,3,1,'2026-11-26',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-27 06:40:46',NULL,'2026-11-27 06:33:50','2026-11-27 06:40:46',NULL),(19,1,1,'2026-11-01',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 01:12:12',NULL),(20,2,1,'2026-11-01',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(21,3,1,'2026-11-01',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(22,1,1,'2026-11-02',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 01:12:12',NULL),(23,2,1,'2026-11-02',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(24,3,1,'2026-11-02',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(25,1,1,'2026-11-03',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 01:12:12',NULL),(26,2,1,'2026-11-03',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(27,3,1,'2026-11-03',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(28,1,1,'2026-11-04',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 01:12:12',NULL),(29,2,1,'2026-11-04',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(30,3,1,'2026-11-04',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(31,1,1,'2026-11-05',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 01:12:12',NULL),(32,2,1,'2026-11-05',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(33,3,1,'2026-11-05',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(34,1,1,'2026-11-06',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 01:12:12',NULL),(35,2,1,'2026-11-06',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(36,3,1,'2026-11-06',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(37,1,1,'2026-11-07',1.00,0.00,1.00,0.00,0.00,0.00,'skipped',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 05:46:29',NULL),(38,2,1,'2026-11-07',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(39,3,1,'2026-11-07',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(40,1,1,'2026-11-08',1.00,0.00,1.00,0.00,0.00,0.00,'skipped',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 05:46:29',NULL),(41,2,1,'2026-11-08',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(42,3,1,'2026-11-08',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(43,1,1,'2026-11-09',1.00,0.00,1.00,0.00,0.00,0.00,'skipped',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 05:46:29',NULL),(44,2,1,'2026-11-09',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(45,3,1,'2026-11-09',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(46,1,1,'2026-11-10',1.00,0.00,1.00,0.00,0.00,0.00,'skipped',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 05:46:29',NULL),(47,2,1,'2026-11-10',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(48,3,1,'2026-11-10',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(49,1,1,'2026-11-11',1.00,0.00,1.00,0.00,0.00,0.00,'skipped',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 05:46:29',NULL),(50,2,1,'2026-11-11',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(51,3,1,'2026-11-11',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(52,1,1,'2026-11-12',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 01:12:12',NULL),(53,2,1,'2026-11-12',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(54,3,1,'2026-11-12',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(55,1,1,'2026-11-13',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 01:12:12',NULL),(56,2,1,'2026-11-13',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(57,3,1,'2026-11-13',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(58,1,1,'2026-11-14',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 01:12:12',NULL),(59,2,1,'2026-11-14',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(60,3,1,'2026-11-14',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(61,1,1,'2026-11-15',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 01:12:12',NULL),(62,2,1,'2026-11-15',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(63,3,1,'2026-11-15',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(64,1,1,'2026-11-16',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 01:12:12',NULL),(65,2,1,'2026-11-16',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(66,3,1,'2026-11-16',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(67,1,1,'2026-11-17',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 01:12:12',NULL),(68,2,1,'2026-11-17',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(69,3,1,'2026-11-17',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(70,1,1,'2026-11-18',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:12','2026-11-30 01:12:12',NULL),(71,2,1,'2026-11-18',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:12','2026-11-30 04:33:06',NULL),(72,3,1,'2026-11-18',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:12','2026-11-30 04:31:04',NULL),(73,1,1,'2026-11-20',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:13','2026-11-30 01:12:13',NULL),(74,2,1,'2026-11-20',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:13','2026-11-30 04:33:06',NULL),(75,3,1,'2026-11-20',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:13','2026-11-30 04:31:04',NULL),(76,1,1,'2026-11-21',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:13','2026-11-30 01:12:13',NULL),(77,2,1,'2026-11-21',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:13','2026-11-30 04:33:06',NULL),(78,3,1,'2026-11-21',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:13','2026-11-30 04:31:04',NULL),(79,1,1,'2026-11-22',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:13','2026-11-30 01:12:13',NULL),(80,2,1,'2026-11-22',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:13','2026-11-30 04:33:06',NULL),(81,3,1,'2026-11-22',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:13','2026-11-30 04:31:04',NULL),(82,1,1,'2026-11-23',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:13','2026-11-30 01:12:13',NULL),(83,2,1,'2026-11-23',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:13','2026-11-30 04:33:06',NULL),(84,3,1,'2026-11-23',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:13','2026-11-30 04:31:04',NULL),(85,1,1,'2026-11-24',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:13','2026-11-30 01:12:13',NULL),(86,2,1,'2026-11-24',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:13','2026-11-30 04:33:06',NULL),(87,3,1,'2026-11-24',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:13','2026-11-30 04:31:04',NULL),(88,1,1,'2026-11-25',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:13','2026-11-30 01:12:13',NULL),(89,2,1,'2026-11-25',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:13','2026-11-30 04:33:06',NULL),(90,3,1,'2026-11-25',0.50,0.00,0.50,0.50,0.00,0.50,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:13','2026-11-30 04:31:04',NULL),(91,1,1,'2026-11-28',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:13','2026-11-30 01:12:13',NULL),(92,2,1,'2026-11-28',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:13','2026-11-30 04:33:06',NULL),(93,3,1,'2026-11-28',0.50,0.00,0.50,1.00,0.00,1.00,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:13','2026-11-30 04:31:04',NULL),(94,1,1,'2026-11-29',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-11-30 01:12:13','2026-11-30 01:12:13',NULL),(95,2,1,'2026-11-29',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:13','2026-11-30 04:33:06',NULL),(96,3,1,'2026-11-29',0.50,0.00,0.50,1.00,0.00,1.00,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:13','2026-11-30 04:31:04',NULL),(97,1,1,'2026-11-30',1.00,0.00,1.00,1.00,0.00,1.00,'completed','2026-11-30 07:39:56',NULL,'2026-11-30 01:12:13','2026-11-30 07:39:56',NULL),(98,2,1,'2026-11-30',1.00,1.00,0.00,1.00,1.00,0.00,'completed','2026-11-30 04:33:06',NULL,'2026-11-30 01:12:13','2026-11-30 04:33:06',NULL),(99,3,1,'2026-11-30',0.50,0.00,0.50,1.00,0.00,1.00,'completed','2026-11-30 04:31:04',NULL,'2026-11-30 01:12:13','2026-11-30 04:31:04',NULL),(100,1,1,'2026-12-01',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(101,2,1,'2026-12-01',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(102,3,1,'2026-12-01',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(103,1,1,'2026-12-02',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(104,2,1,'2026-12-02',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(105,3,1,'2026-12-02',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(106,1,2,'2026-12-03',1.00,0.00,1.00,1.00,0.00,1.00,'completed','2026-12-03 02:12:54',NULL,'2026-12-03 01:51:58','2026-12-03 02:12:54',NULL),(107,2,2,'2026-12-03',1.00,1.00,0.00,NULL,0.00,0.00,'failed',NULL,'no','2026-12-03 01:51:58','2026-12-03 02:13:10',NULL),(108,3,2,'2026-12-03',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 02:11:42',NULL),(109,1,1,'2026-12-04',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(110,2,1,'2026-12-04',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(111,3,1,'2026-12-04',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(112,1,1,'2026-12-05',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(113,2,1,'2026-12-05',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(114,3,1,'2026-12-05',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(115,1,1,'2026-12-06',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(116,2,1,'2026-12-06',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(117,3,1,'2026-12-06',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(118,1,1,'2026-12-07',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:58','2026-12-03 01:51:58',NULL),(119,2,1,'2026-12-07',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(120,3,1,'2026-12-07',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(121,1,1,'2026-12-08',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(122,2,1,'2026-12-08',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(123,3,1,'2026-12-08',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(124,1,1,'2026-12-09',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(125,2,1,'2026-12-09',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(126,3,1,'2026-12-09',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(127,1,1,'2026-12-10',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(128,2,1,'2026-12-10',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(129,3,1,'2026-12-10',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(130,1,1,'2026-12-11',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(131,2,1,'2026-12-11',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(132,3,1,'2026-12-11',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(133,1,1,'2026-12-12',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(134,2,1,'2026-12-12',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(135,3,1,'2026-12-12',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(136,1,1,'2026-12-13',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(137,2,1,'2026-12-13',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(138,3,1,'2026-12-13',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(139,1,1,'2026-12-14',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(140,2,1,'2026-12-14',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(141,3,1,'2026-12-14',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(142,1,1,'2026-12-15',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(143,2,1,'2026-12-15',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(144,3,1,'2026-12-15',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(145,1,1,'2026-12-16',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(146,2,1,'2026-12-16',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(147,3,1,'2026-12-16',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(148,1,1,'2026-12-17',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(149,2,1,'2026-12-17',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(150,3,1,'2026-12-17',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(151,1,1,'2026-12-18',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(152,2,1,'2026-12-18',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(153,3,1,'2026-12-18',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(154,1,1,'2026-12-19',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(155,2,1,'2026-12-19',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(156,3,1,'2026-12-19',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(157,1,1,'2026-12-20',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(158,2,1,'2026-12-20',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(159,3,1,'2026-12-20',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(160,1,1,'2026-12-21',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(161,2,1,'2026-12-21',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(162,3,1,'2026-12-21',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(163,1,1,'2026-12-22',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(164,2,1,'2026-12-22',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(165,3,1,'2026-12-22',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(166,1,1,'2026-12-23',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(167,2,1,'2026-12-23',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(168,3,1,'2026-12-23',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(169,1,1,'2026-12-24',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(170,2,1,'2026-12-24',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(171,3,1,'2026-12-24',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(172,1,1,'2026-12-25',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(173,2,1,'2026-12-25',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(174,3,1,'2026-12-25',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(175,1,1,'2026-12-26',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(176,2,1,'2026-12-26',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(177,3,1,'2026-12-26',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(178,1,1,'2026-12-27',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(179,2,1,'2026-12-27',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(180,3,1,'2026-12-27',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(181,1,1,'2026-12-28',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(182,2,1,'2026-12-28',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(183,3,1,'2026-12-28',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(184,1,1,'2026-12-29',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(185,2,1,'2026-12-29',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(186,3,1,'2026-12-29',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(187,1,1,'2026-12-30',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(188,2,1,'2026-12-30',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(189,3,1,'2026-12-30',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(190,1,1,'2026-12-31',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(191,2,1,'2026-12-31',1.00,1.00,0.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(192,3,1,'2026-12-31',0.50,0.00,0.50,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 01:51:59','2026-12-03 01:51:59',NULL),(193,4,2,'2026-12-03',1.00,0.00,1.00,NULL,0.00,0.00,'pending',NULL,NULL,'2026-12-03 02:00:19','2026-12-03 02:11:42',NULL);
/*!40000 ALTER TABLE `deliveries` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `delivery_lines`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `delivery_lines` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `employee_id` bigint(20) unsigned DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `delivery_lines_employee_id_foreign` (`employee_id`),
  CONSTRAINT `delivery_lines_employee_id_foreign` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `delivery_lines` WRITE;
/*!40000 ALTER TABLE `delivery_lines` DISABLE KEYS */;
INSERT INTO `delivery_lines` VALUES (1,'line1',NULL,1,1,'2026-11-27 06:21:41','2026-11-27 06:21:41'),(2,'Tushar Line',NULL,2,1,'2026-12-03 02:05:56','2026-12-03 02:05:56');
/*!40000 ALTER TABLE `delivery_lines` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `employee_allocations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `employee_allocations` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `employee_id` bigint(20) unsigned NOT NULL,
  `allocation_date` date NOT NULL,
  `allocated_liters` decimal(8,2) NOT NULL,
  `cow_liters` decimal(8,2) NOT NULL DEFAULT 0.00,
  `buffalo_liters` decimal(8,2) NOT NULL DEFAULT 0.00,
  `allocated_at` timestamp NULL DEFAULT NULL,
  `note` varchar(255) DEFAULT NULL,
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `employee_allocations_created_by_foreign` (`created_by`),
  KEY `ea_employee_id_idx` (`employee_id`),
  CONSTRAINT `employee_allocations_created_by_foreign` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `employee_allocations_employee_id_foreign` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=66 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `employee_allocations` WRITE;
/*!40000 ALTER TABLE `employee_allocations` DISABLE KEYS */;
INSERT INTO `employee_allocations` VALUES (1,1,'2026-11-19',20.00,10.00,10.00,'2026-11-19 06:22:26',NULL,1,'2026-11-19 06:22:26','2026-11-19 06:22:26'),(2,1,'2026-11-27',110.00,10.00,100.00,'2026-11-27 05:58:58',NULL,1,'2026-11-27 05:58:58','2026-11-27 05:58:58'),(3,1,'2026-11-26',40.00,10.00,30.00,'2026-11-27 06:33:50',NULL,1,'2026-11-27 06:33:50','2026-11-27 06:33:50'),(7,1,'2026-11-01',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(8,1,'2026-11-02',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(9,1,'2026-11-03',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(10,1,'2026-11-04',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(11,1,'2026-11-05',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(12,1,'2026-11-06',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(13,1,'2026-11-07',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(14,1,'2026-11-08',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(15,1,'2026-11-09',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(16,1,'2026-11-10',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(17,1,'2026-11-11',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(18,1,'2026-11-12',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(19,1,'2026-11-13',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(20,1,'2026-11-14',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(21,1,'2026-11-15',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(22,1,'2026-11-16',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(23,1,'2026-11-17',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(24,1,'2026-11-18',160.00,10.00,150.00,'2026-11-30 01:12:12',NULL,1,'2026-11-30 01:12:12','2026-11-30 01:12:12'),(25,1,'2026-11-20',160.00,10.00,150.00,'2026-11-30 01:12:13',NULL,1,'2026-11-30 01:12:13','2026-11-30 01:12:13'),(26,1,'2026-11-21',160.00,10.00,150.00,'2026-11-30 01:12:13',NULL,1,'2026-11-30 01:12:13','2026-11-30 01:12:13'),(27,1,'2026-11-22',160.00,10.00,150.00,'2026-11-30 01:12:13',NULL,1,'2026-11-30 01:12:13','2026-11-30 01:12:13'),(28,1,'2026-11-23',160.00,10.00,150.00,'2026-11-30 01:12:13',NULL,1,'2026-11-30 01:12:13','2026-11-30 01:12:13'),(29,1,'2026-11-24',160.00,10.00,150.00,'2026-11-30 01:12:13',NULL,1,'2026-11-30 01:12:13','2026-11-30 01:12:13'),(30,1,'2026-11-25',160.00,10.00,150.00,'2026-11-30 01:12:13',NULL,1,'2026-11-30 01:12:13','2026-11-30 01:12:13'),(31,1,'2026-11-28',160.00,10.00,150.00,'2026-11-30 01:12:13',NULL,1,'2026-11-30 01:12:13','2026-11-30 01:12:13'),(32,1,'2026-11-29',160.00,10.00,150.00,'2026-11-30 01:12:13',NULL,1,'2026-11-30 01:12:13','2026-11-30 01:12:13'),(33,1,'2026-11-30',160.00,10.00,150.00,'2026-11-30 01:12:13',NULL,1,'2026-11-30 01:12:13','2026-11-30 01:12:13'),(34,1,'2026-12-01',125.00,25.00,100.00,'2026-12-03 01:51:58',NULL,1,'2026-12-03 01:51:58','2026-12-03 01:51:58'),(35,1,'2026-12-02',125.00,25.00,100.00,'2026-12-03 01:51:58',NULL,1,'2026-12-03 01:51:58','2026-12-03 01:51:58'),(36,1,'2026-12-03',125.00,25.00,100.00,'2026-12-03 01:51:58',NULL,1,'2026-12-03 01:51:58','2026-12-03 01:51:58'),(37,1,'2026-12-04',125.00,25.00,100.00,'2026-12-03 01:51:58',NULL,1,'2026-12-03 01:51:58','2026-12-03 01:51:58'),(38,1,'2026-12-05',125.00,25.00,100.00,'2026-12-03 01:51:58',NULL,1,'2026-12-03 01:51:58','2026-12-03 01:51:58'),(39,1,'2026-12-06',125.00,25.00,100.00,'2026-12-03 01:51:58',NULL,1,'2026-12-03 01:51:58','2026-12-03 01:51:58'),(40,1,'2026-12-07',125.00,25.00,100.00,'2026-12-03 01:51:58',NULL,1,'2026-12-03 01:51:58','2026-12-03 01:51:58'),(41,1,'2026-12-08',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(42,1,'2026-12-09',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(43,1,'2026-12-10',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(44,1,'2026-12-11',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(45,1,'2026-12-12',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(46,1,'2026-12-13',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(47,1,'2026-12-14',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(48,1,'2026-12-15',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(49,1,'2026-12-16',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(50,1,'2026-12-17',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(51,1,'2026-12-18',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(52,1,'2026-12-19',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(53,1,'2026-12-20',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(54,1,'2026-12-21',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(55,1,'2026-12-22',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(56,1,'2026-12-23',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(57,1,'2026-12-24',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(58,1,'2026-12-25',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(59,1,'2026-12-26',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(60,1,'2026-12-27',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(61,1,'2026-12-28',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(62,1,'2026-12-29',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(63,1,'2026-12-30',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(64,1,'2026-12-31',125.00,25.00,100.00,'2026-12-03 01:51:59',NULL,1,'2026-12-03 01:51:59','2026-12-03 01:51:59'),(65,2,'2026-12-03',115.00,35.00,80.00,'2026-12-03 02:11:42',NULL,1,'2026-12-03 02:11:42','2026-12-03 02:11:42');
/*!40000 ALTER TABLE `employee_allocations` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `employee_otps`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `employee_otps` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `employee_id` bigint(20) unsigned NOT NULL,
  `otp` varchar(6) NOT NULL,
  `purpose` varchar(255) NOT NULL DEFAULT 'bill_collection',
  `expires_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `used_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `employee_otps_employee_id_foreign` (`employee_id`),
  CONSTRAINT `employee_otps_employee_id_foreign` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `employee_otps` WRITE;
/*!40000 ALTER TABLE `employee_otps` DISABLE KEYS */;
/*!40000 ALTER TABLE `employee_otps` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `employees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `employees` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `employee_code` varchar(255) NOT NULL,
  `address` text DEFAULT NULL,
  `default_cow_liters` decimal(8,2) NOT NULL DEFAULT 0.00,
  `default_buffalo_liters` decimal(8,2) NOT NULL DEFAULT 0.00,
  `joining_date` date DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `employees_employee_code_unique` (`employee_code`),
  KEY `employees_user_id_foreign` (`user_id`),
  CONSTRAINT `employees_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `employees` WRITE;
/*!40000 ALTER TABLE `employees` DISABLE KEYS */;
INSERT INTO `employees` VALUES (1,2,'EMP0001','12, Main Street, Pune',0.00,0.00,'2026-04-21','2026-10-21 07:27:31','2026-10-21 07:27:31',NULL),(2,7,'EMP0007','katraj',35.00,75.00,'2026-12-01','2026-12-03 02:05:36','2026-12-03 02:05:36',NULL);
/*!40000 ALTER TABLE `employees` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `migrations` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `migration` varchar(255) NOT NULL,
  `batch` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=36 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `migrations` WRITE;
/*!40000 ALTER TABLE `migrations` DISABLE KEYS */;
INSERT INTO `migrations` VALUES (1,'0001_01_01_000000_create_users_table',1),(2,'0001_01_01_000001_create_cache_table',1),(3,'0001_01_01_000002_create_jobs_table',1),(4,'2024_01_01_000001_add_custom_columns_to_users_table',1),(5,'2024_01_01_000002_create_employees_table',1),(6,'2024_01_01_000003_create_customers_table',1),(7,'2024_01_01_000004_create_employee_allocations_table',1),(8,'2024_01_01_000005_create_deliveries_table',1),(9,'2024_01_01_000006_create_bills_table',1),(10,'2024_01_01_000007_create_payments_table',1),(11,'2024_01_01_000008_create_notifications_table',1),(12,'2024_01_01_000009_create_activity_logs_table',1),(13,'2024_01_01_000010_create_system_settings_table',1),(14,'2024_01_02_000001_fix_employee_allocations_additive',1),(15,'2026_05_28_180220_create_personal_access_tokens_table',1),(16,'2026_06_06_000001_create_delivery_lines_table',1),(17,'2026_06_06_000002_add_line_fields_to_customers',1),(18,'2026_06_06_000003_create_milk_rates_table',1),(19,'2026_06_06_000004_add_milk_type_columns',1),(20,'2026_06_07_000001_employee_bill_collection',1),(21,'2026_06_15_114127_create_milk_return_requests_table',1),(22,'2026_06_15_120120_add_approve_reject_to_activity_logs_action_enum',1),(23,'2026_06_15_130000_add_unique_index_to_users_phone',1),(24,'2026_07_29_000001_fix_notifications_log_type_enum',1),(25,'2026_07_29_000002_make_users_email_nullable',1),(26,'2026_09_18_000001_add_review_fields_to_payments_table',1),(27,'2026_10_08_000001_add_default_liters_to_employees_table',1),(28,'2026_10_08_000002_make_created_by_nullable_on_employee_allocations',1),(29,'2026_10_21_000001_create_products_table',2),(30,'2026_10_21_000002_widen_products_image_column',3),(31,'2026_11_19_000001_create_product_sales_table',4),(32,'2026_11_19_000002_add_location_to_customers_table',5),(33,'2026_11_19_000003_add_public_token_to_bills_table',6),(34,'2026_12_04_000001_create_shop_orders_tables',7),(35,'2026_12_05_000001_add_delivery_payment_to_shop_orders',8);
/*!40000 ALTER TABLE `migrations` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `milk_rates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `milk_rates` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `type` enum('cow','buffalo') NOT NULL,
  `rate_per_liter` decimal(8,2) NOT NULL,
  `effective_from` date NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `milk_rates_type_effective_from_unique` (`type`,`effective_from`),
  KEY `milk_rates_type_effective_from_index` (`type`,`effective_from`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `milk_rates` WRITE;
/*!40000 ALTER TABLE `milk_rates` DISABLE KEYS */;
INSERT INTO `milk_rates` VALUES (1,'cow',50.00,'2024-01-01','2026-10-21 07:27:25','2026-10-21 07:27:25'),(2,'buffalo',70.00,'2024-01-01','2026-10-21 07:27:25','2026-10-21 07:27:25');
/*!40000 ALTER TABLE `milk_rates` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `milk_return_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `milk_return_requests` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `employee_id` bigint(20) unsigned NOT NULL,
  `allocation_date` date NOT NULL,
  `cow_liters` decimal(8,2) NOT NULL DEFAULT 0.00,
  `buffalo_liters` decimal(8,2) NOT NULL DEFAULT 0.00,
  `total_liters` decimal(8,2) NOT NULL DEFAULT 0.00,
  `reason` text DEFAULT NULL,
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `reviewed_by` bigint(20) unsigned DEFAULT NULL,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `admin_note` text DEFAULT NULL,
  `return_allocation_id` bigint(20) unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `milk_return_requests_employee_id_foreign` (`employee_id`),
  KEY `milk_return_requests_reviewed_by_foreign` (`reviewed_by`),
  KEY `milk_return_requests_return_allocation_id_foreign` (`return_allocation_id`),
  CONSTRAINT `milk_return_requests_employee_id_foreign` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE,
  CONSTRAINT `milk_return_requests_return_allocation_id_foreign` FOREIGN KEY (`return_allocation_id`) REFERENCES `employee_allocations` (`id`) ON DELETE SET NULL,
  CONSTRAINT `milk_return_requests_reviewed_by_foreign` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `milk_return_requests` WRITE;
/*!40000 ALTER TABLE `milk_return_requests` DISABLE KEYS */;
/*!40000 ALTER TABLE `milk_return_requests` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `notifications_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `notifications_log` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `type` varchar(20) NOT NULL,
  `subject` varchar(255) DEFAULT NULL,
  `body` text NOT NULL,
  `delivery_id` bigint(20) unsigned DEFAULT NULL,
  `bill_id` bigint(20) unsigned DEFAULT NULL,
  `status` enum('pending','sent','failed') NOT NULL DEFAULT 'pending',
  `sent_at` timestamp NULL DEFAULT NULL,
  `error_message` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `notifications_log_delivery_id_foreign` (`delivery_id`),
  KEY `notifications_log_bill_id_foreign` (`bill_id`),
  KEY `notifications_log_user_id_status_index` (`user_id`,`status`),
  CONSTRAINT `notifications_log_bill_id_foreign` FOREIGN KEY (`bill_id`) REFERENCES `bills` (`id`) ON DELETE SET NULL,
  CONSTRAINT `notifications_log_delivery_id_foreign` FOREIGN KEY (`delivery_id`) REFERENCES `deliveries` (`id`) ON DELETE SET NULL,
  CONSTRAINT `notifications_log_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `notifications_log` WRITE;
/*!40000 ALTER TABLE `notifications_log` DISABLE KEYS */;
INSERT INTO `notifications_log` VALUES (1,3,'delivery','Milk Delivery Completed','Dear Suresh Kumar, your milk delivery of 1.00 L is completed on 30 Nov, 01:09 PM. Thank you! — Nitin Dugdhalay',NULL,NULL,'sent','2026-11-30 07:39:56',NULL,'2026-11-30 07:39:56','2026-11-30 07:39:56'),(2,3,'delivery','Milk Delivery Completed','Dear Suresh Kumar, your milk delivery of 1.00 L is completed on 03 Dec, 07:42 AM. Thank you! — Nitin Dugdhalay',NULL,NULL,'sent','2026-12-03 02:12:54',NULL,'2026-12-03 02:12:54','2026-12-03 02:12:54');
/*!40000 ALTER TABLE `notifications_log` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `payments` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `bill_id` bigint(20) unsigned NOT NULL,
  `customer_id` bigint(20) unsigned NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `payment_method` enum('cash','upi','bank_transfer','online') NOT NULL DEFAULT 'cash',
  `transaction_id` varchar(255) DEFAULT NULL,
  `payment_date` timestamp NULL DEFAULT NULL,
  `status` enum('pending','success','failed') NOT NULL DEFAULT 'pending',
  `receipt_url` varchar(255) DEFAULT NULL,
  `payment_photo` varchar(255) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `recorded_by` bigint(20) unsigned DEFAULT NULL,
  `collected_by_employee_id` bigint(20) unsigned DEFAULT NULL,
  `reviewed_by` bigint(20) unsigned DEFAULT NULL,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `admin_note` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `payments_recorded_by_foreign` (`recorded_by`),
  KEY `payments_customer_id_status_index` (`customer_id`,`status`),
  KEY `payments_bill_id_status_index` (`bill_id`,`status`),
  KEY `payments_collected_by_employee_id_foreign` (`collected_by_employee_id`),
  KEY `payments_reviewed_by_foreign` (`reviewed_by`),
  CONSTRAINT `payments_bill_id_foreign` FOREIGN KEY (`bill_id`) REFERENCES `bills` (`id`) ON DELETE CASCADE,
  CONSTRAINT `payments_collected_by_employee_id_foreign` FOREIGN KEY (`collected_by_employee_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL,
  CONSTRAINT `payments_customer_id_foreign` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `payments_recorded_by_foreign` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `payments_reviewed_by_foreign` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
INSERT INTO `payments` VALUES (1,1,1,510.00,'upi','123456789012','2026-12-03 07:03:34','pending',NULL,'payment_screenshots/yWzcdTTFV6WjlrMdz9N2SogEBXmKjCvb4PwvFvjB.png','Submitted from invoice link · UTR: 123456789012',3,NULL,NULL,NULL,NULL,'2026-12-03 07:03:35','2026-12-03 07:03:47','2026-12-03 07:03:47'),(2,1,1,510.00,'upi',NULL,'2026-12-04 07:10:40','pending',NULL,'payment_screenshots/HqSQWX8pgTiseEbdn2oJ4HvqyeyUvfqbngNq7Hxj.png','Submitted from invoice link',3,NULL,NULL,NULL,NULL,'2026-12-04 07:10:42','2026-12-04 07:10:42',NULL);
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `product_sales`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `product_sales` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `customer_id` bigint(20) unsigned NOT NULL,
  `product_id` bigint(20) unsigned DEFAULT NULL,
  `product_name` varchar(255) NOT NULL,
  `unit` varchar(30) NOT NULL,
  `quantity` decimal(8,2) NOT NULL,
  `unit_price` decimal(10,2) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `sale_date` date NOT NULL,
  `employee_id` bigint(20) unsigned DEFAULT NULL,
  `shop_order_id` bigint(20) unsigned DEFAULT NULL,
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `product_sales_product_id_foreign` (`product_id`),
  KEY `product_sales_employee_id_foreign` (`employee_id`),
  KEY `product_sales_created_by_foreign` (`created_by`),
  KEY `product_sales_customer_id_sale_date_index` (`customer_id`,`sale_date`),
  KEY `product_sales_sale_date_index` (`sale_date`),
  KEY `product_sales_shop_order_id_foreign` (`shop_order_id`),
  CONSTRAINT `product_sales_created_by_foreign` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `product_sales_customer_id_foreign` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `product_sales_employee_id_foreign` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL,
  CONSTRAINT `product_sales_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL,
  CONSTRAINT `product_sales_shop_order_id_foreign` FOREIGN KEY (`shop_order_id`) REFERENCES `shop_orders` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `product_sales` WRITE;
/*!40000 ALTER TABLE `product_sales` DISABLE KEYS */;
INSERT INTO `product_sales` VALUES (1,1,6,'Fresh Paneer','250 g',2.00,100.00,200.00,'2026-11-19',1,NULL,2,NULL,'2026-11-19 06:10:45','2026-11-19 06:10:49','2026-11-19 06:10:49'),(2,1,8,'Pure Cow Ghee','500 ml',1.00,350.00,350.00,'2026-11-19',1,NULL,1,NULL,'2026-11-19 06:10:46','2026-11-19 06:10:48','2026-11-19 06:10:48'),(3,1,6,'Fresh Paneer','250 g',2.00,100.00,200.00,'2026-11-19',1,NULL,2,NULL,'2026-11-19 06:15:23','2026-11-19 06:15:23',NULL),(4,2,8,'Pure Cow Ghee','500 ml',1.00,350.00,350.00,'2026-11-19',1,NULL,1,'Diwali order','2026-11-19 06:15:24','2026-11-19 06:28:44','2026-11-19 06:28:44'),(5,1,9,'Shrikhand','250 g',1.00,90.00,90.00,'2026-11-19',1,NULL,1,NULL,'2026-11-19 06:25:40','2026-11-19 06:25:40',NULL),(6,2,3,'Fresh Curd (Dahi)','500 g',1.00,40.00,40.00,'2026-11-19',1,NULL,1,NULL,'2026-11-19 06:28:54','2026-11-19 06:28:54',NULL),(7,1,3,'Fresh Curd (Dahi)','500 g',1.00,40.00,40.00,'2026-11-27',1,NULL,1,NULL,'2026-11-27 06:03:02','2026-11-27 06:03:02',NULL),(8,1,4,'Buttermilk (Taak)','500 ml',2.00,20.00,40.00,'2026-11-27',1,NULL,1,NULL,'2026-11-27 06:03:11','2026-11-27 06:03:11',NULL),(9,3,3,'Fresh Curd (Dahi)','500 g',1.00,40.00,40.00,'2026-11-27',1,NULL,1,NULL,'2026-11-27 06:18:54','2026-11-27 06:18:54',NULL),(10,3,4,'Buttermilk (Taak)','500 ml',1.00,20.00,20.00,'2026-11-27',1,NULL,1,NULL,'2026-11-27 06:19:01','2026-11-27 06:19:01',NULL);
/*!40000 ALTER TABLE `product_sales` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `products` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `category` varchar(50) NOT NULL DEFAULT 'Milk',
  `description` varchar(500) DEFAULT NULL,
  `price` decimal(10,2) NOT NULL,
  `mrp` decimal(10,2) DEFAULT NULL,
  `unit` varchar(30) NOT NULL,
  `image` varchar(1000) DEFAULT NULL,
  `is_available` tinyint(1) NOT NULL DEFAULT 1,
  `sort_order` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `products_is_available_sort_order_index` (`is_available`,`sort_order`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (1,'Cow Milk','Milk','Fresh, pure cow milk delivered every morning.',50.00,NULL,'1 Litre','products/nitin-milk-cow.png',1,1,'2026-10-21 07:35:47','2026-12-04 23:56:44'),(2,'Buffalo Milk','Milk','Thick, creamy buffalo milk rich in fat.',70.00,NULL,'1 Litre','products/nitin-milk-buffalo.png',1,2,'2026-10-21 07:35:47','2026-12-04 23:56:44'),(3,'Fresh Curd (Dahi)','Curd','Thick set curd made from pure milk.',40.00,NULL,'500 g','products/nd-curd.png',1,3,'2026-10-21 07:35:47','2026-12-04 23:50:28'),(4,'Buttermilk (Taak)','Drinks','Refreshing spiced buttermilk.',20.00,NULL,'500 ml','products/nd-buttermilk.png',1,4,'2026-10-21 07:35:47','2026-12-04 23:50:28'),(5,'Sweet Lassi','Drinks','Chilled creamy lassi.',30.00,NULL,'250 ml','products/nd-lassi.png',1,5,'2026-10-21 07:35:47','2026-12-04 23:50:28'),(6,'Fresh Paneer','Paneer','Soft, fresh paneer made daily.',100.00,110.00,'250 g','products/nd-paneer.png',1,6,'2026-10-21 07:35:47','2026-12-04 23:50:28'),(7,'White Butter','Butter','Homemade white butter (loni).',120.00,NULL,'250 g','products/nd-butter.png',1,7,'2026-10-21 07:35:47','2026-12-04 23:50:28'),(8,'Pure Cow Ghee','Ghee','Traditional desi cow ghee.',350.00,380.00,'500 ml','products/nd-ghee.png',1,8,'2026-10-21 07:35:47','2026-12-04 23:50:28'),(9,'Shrikhand','Sweets','Rich kesar-elaichi shrikhand.',90.00,NULL,'250 g','products/nd-shrikhand.png',1,9,'2026-10-21 07:35:47','2026-12-04 23:50:28'),(10,'Khoa (Mawa)','Sweets','Fresh khoa for sweets and desserts.',160.00,NULL,'500 g','products/nd-khoa.png',1,10,'2026-10-21 07:35:47','2026-12-04 23:50:28');
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `shop_order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `shop_order_items` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `shop_order_id` bigint(20) unsigned NOT NULL,
  `product_id` bigint(20) unsigned DEFAULT NULL,
  `product_name` varchar(255) NOT NULL,
  `unit` varchar(30) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `quantity` smallint(5) unsigned NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `shop_order_items_shop_order_id_foreign` (`shop_order_id`),
  KEY `shop_order_items_product_id_foreign` (`product_id`),
  CONSTRAINT `shop_order_items_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL,
  CONSTRAINT `shop_order_items_shop_order_id_foreign` FOREIGN KEY (`shop_order_id`) REFERENCES `shop_orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `shop_order_items` WRITE;
/*!40000 ALTER TABLE `shop_order_items` DISABLE KEYS */;
INSERT INTO `shop_order_items` VALUES (3,2,1,'Cow Milk','1 Litre',50.00,1,50.00,'2026-12-05 00:28:42','2026-12-05 00:28:42'),(4,2,4,'Buttermilk (Taak)','500 ml',20.00,1,20.00,'2026-12-05 00:28:42','2026-12-05 00:28:42'),(5,2,5,'Sweet Lassi','250 ml',30.00,1,30.00,'2026-12-05 00:28:42','2026-12-05 00:28:42'),(16,10,1,'Cow Milk','1 Litre',50.00,1,50.00,'2026-12-05 04:34:51','2026-12-05 04:34:51'),(17,10,2,'Buffalo Milk','1 Litre',70.00,1,70.00,'2026-12-05 04:34:51','2026-12-05 04:34:51'),(18,10,3,'Fresh Curd (Dahi)','500 g',40.00,1,40.00,'2026-12-05 04:34:51','2026-12-05 04:34:51'),(19,10,4,'Buttermilk (Taak)','500 ml',20.00,1,20.00,'2026-12-05 04:34:51','2026-12-05 04:34:51'),(20,10,5,'Sweet Lassi','250 ml',30.00,1,30.00,'2026-12-05 04:34:51','2026-12-05 04:34:51'),(21,11,1,'Cow Milk','1 Litre',50.00,6,300.00,'2026-12-05 04:37:26','2026-12-05 04:37:26'),(22,12,6,'Fresh Paneer','250 g',100.00,1,100.00,'2026-12-05 04:42:22','2026-12-05 04:42:22'),(23,13,5,'Sweet Lassi','250 ml',30.00,4,120.00,'2026-12-05 04:45:27','2026-12-05 04:45:27');
/*!40000 ALTER TABLE `shop_order_items` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `shop_orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `shop_orders` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `order_no` varchar(20) NOT NULL,
  `customer_id` bigint(20) unsigned DEFAULT NULL,
  `employee_id` bigint(20) unsigned DEFAULT NULL,
  `assigned_at` timestamp NULL DEFAULT NULL,
  `customer_name` varchar(100) NOT NULL,
  `phone` varchar(15) NOT NULL,
  `address` varchar(400) NOT NULL,
  `delivery_date` date DEFAULT NULL,
  `notes` varchar(500) DEFAULT NULL,
  `total` decimal(10,2) NOT NULL,
  `status` enum('new','confirmed','delivered','cancelled') NOT NULL DEFAULT 'new',
  `payment_mode` enum('cash','online','monthly_bill') DEFAULT NULL,
  `paid_amount` decimal(10,2) DEFAULT NULL,
  `payment_ref` varchar(100) DEFAULT NULL,
  `payment_screenshot` varchar(255) DEFAULT NULL,
  `delivered_at` timestamp NULL DEFAULT NULL,
  `delivered_by` bigint(20) unsigned DEFAULT NULL,
  `admin_note` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `shop_orders_order_no_unique` (`order_no`),
  KEY `shop_orders_customer_id_foreign` (`customer_id`),
  KEY `shop_orders_status_created_at_index` (`status`,`created_at`),
  KEY `shop_orders_delivered_by_foreign` (`delivered_by`),
  KEY `shop_orders_employee_id_status_index` (`employee_id`,`status`),
  CONSTRAINT `shop_orders_customer_id_foreign` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE SET NULL,
  CONSTRAINT `shop_orders_delivered_by_foreign` FOREIGN KEY (`delivered_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `shop_orders_employee_id_foreign` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=31 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `shop_orders` WRITE;
/*!40000 ALTER TABLE `shop_orders` DISABLE KEYS */;
INSERT INTO `shop_orders` VALUES (2,'ND00002',NULL,1,'2026-12-05 04:35:29','Demo Customer','9000000001','Demo Address, Pune','2026-12-06',NULL,100.00,'confirmed',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-05 00:28:42','2026-12-05 04:35:29'),(10,'ND00010',1,1,'2026-12-05 04:35:18','Suresh Kumar','9111111111','Pune katraj','2026-12-06',NULL,210.00,'confirmed',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-05 04:34:51','2026-12-05 04:35:18'),(11,'ND00011',1,1,'2026-12-05 04:43:19','Suresh Kumar','9111111111','Pune katraj','2026-12-06',NULL,300.00,'confirmed',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-05 04:37:26','2026-12-05 04:43:19'),(12,'ND00012',1,1,'2026-12-05 04:43:15','Suresh Kumar','9111111111','Pune katraj','2026-12-06',NULL,100.00,'confirmed',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-05 04:42:22','2026-12-05 04:43:15'),(13,'ND00013',NULL,1,'2026-12-05 04:46:02','Demo Customer','9000000001','Demo Address, Pune','2026-12-06',NULL,120.00,'confirmed',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-05 04:45:27','2026-12-05 04:46:02');
/*!40000 ALTER TABLE `shop_orders` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `system_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `system_settings` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `key` varchar(255) NOT NULL,
  `value` text DEFAULT NULL,
  `group` varchar(255) NOT NULL DEFAULT 'general',
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `system_settings_key_unique` (`key`)
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `system_settings` WRITE;
/*!40000 ALTER TABLE `system_settings` DISABLE KEYS */;
INSERT INTO `system_settings` VALUES (1,'milk_rate_per_liter','60','billing','Default milk rate per liter (INR)','2026-10-21 07:27:31','2026-10-21 07:27:31'),(2,'bill_due_days','10','billing','Days after month end before bill is due','2026-10-21 07:27:31','2026-10-21 07:27:31'),(3,'reminder_days_before','2','notifications','Days before due to send reminder','2026-10-21 07:27:31','2026-10-21 07:27:31'),(4,'company_name','Nitin Dugdhalay','general','Company name','2026-10-21 07:27:31','2026-10-21 07:27:31'),(5,'company_phone','9876543210','general','Company contact number','2026-10-21 07:27:31','2026-10-21 07:27:31'),(6,'whatsapp_order_number','','branding',NULL,'2026-11-27 06:52:02','2026-11-27 06:52:10'),(7,'brand_logo','','branding',NULL,'2026-11-27 06:52:05','2026-11-27 06:52:09'),(8,'brand_favicon','','branding',NULL,'2026-11-27 06:52:05','2026-11-27 06:52:09'),(9,'landing_content','{\"hero\":{\"badgeText\":\"\\u092a\\u0930\\u093f\\u0938\\u0930\\u093e\\u0924\\u0940\\u0932 5,000+ \\u0915\\u0941\\u091f\\u0941\\u0902\\u092c\\u093e\\u0902\\u091a\\u093e \\u0935\\u093f\\u0936\\u094d\\u0935\\u093e\\u0938\",\"tagline\":\"\\u0936\\u0941\\u0926\\u094d\\u0927 \\u0926\\u0942\\u0927 \\u00b7 \\u0918\\u0930\\u092a\\u094b\\u091a \\u0938\\u0947\\u0935\\u093e\",\"title\":\"\\u0936\\u0941\\u0926\\u094d\\u0927 \\u0917\\u093e\\u092f \\u0935 \\u092e\\u094d\\u0939\\u0936\\u0940\\u091a\\u0947 \\u0926\\u0942\\u0927,\",\"highlight\":\"\\u0925\\u0947\\u091f \\u0924\\u0941\\u092e\\u091a\\u094d\\u092f\\u093e \\u0926\\u093e\\u0930\\u093e\\u0924\",\"description\":\"\\u0928\\u093f\\u0924\\u0940\\u0928 \\u0926\\u0941\\u0917\\u094d\\u0927\\u093e\\u0932\\u092f \\u0926\\u0930\\u0930\\u094b\\u091c \\u0938\\u0915\\u093e\\u0933\\u0940 \\u0924\\u093e\\u091c\\u0947 \\u0906\\u0923\\u093f \\u0936\\u0941\\u0926\\u094d\\u0927 \\u0926\\u0942\\u0927 \\u0924\\u0941\\u092e\\u091a\\u094d\\u092f\\u093e \\u0918\\u0930\\u0940 \\u092a\\u094b\\u0939\\u094b\\u091a\\u0935\\u0924\\u0947 \\u2014 \\u0915\\u094b\\u0923\\u0924\\u0940\\u0939\\u0940 \\u092d\\u0947\\u0938\\u0933 \\u0928\\u093e\\u0939\\u0940, \\u0915\\u094b\\u0923\\u0924\\u0947\\u0939\\u0940 \\u092a\\u094d\\u0930\\u093f\\u091d\\u0930\\u094d\\u0935\\u0947\\u091f\\u093f\\u0935\\u094d\\u0939 \\u0928\\u093e\\u0939\\u0940\\u0924, \\u092b\\u0915\\u094d\\u0924 \\u0906\\u0930\\u094b\\u0917\\u094d\\u092f\\u0926\\u093e\\u092f\\u0940 \\u092a\\u094c\\u0937\\u094d\\u091f\\u093f\\u0915\\u0924\\u093e. \\u0930\\u093e\\u091c\\u0917\\u0921 \\u092d\\u094b\\u0930\\u091a\\u094d\\u092f\\u093e \\u092a\\u0930\\u093f\\u0938\\u0930\\u093e\\u0924\\u0940\\u0932 \\u0939\\u091c\\u093e\\u0930\\u094b \\u0915\\u0941\\u091f\\u0941\\u0902\\u092c\\u093e\\u0902\\u091a\\u093e \\u0926\\u0939\\u093e \\u0935\\u0930\\u094d\\u0937\\u093e\\u0902\\u0939\\u0942\\u0928 \\u0905\\u0927\\u093f\\u0915 \\u0915\\u093e\\u0933\\u093e\\u091a\\u093e \\u0935\\u093f\\u0936\\u094d\\u0935\\u093e\\u0938.\"},\"stats\":[{\"value\":\"10+\",\"label\":\"\\u0935\\u0930\\u094d\\u0937\\u093e\\u0902\\u091a\\u093e \\u0935\\u093f\\u0936\\u094d\\u0935\\u093e\\u0938\"},{\"value\":\"5,000+\",\"label\":\"\\u0906\\u0928\\u0902\\u0926\\u0940 \\u0915\\u0941\\u091f\\u0941\\u0902\\u092c\\u0947\"},{\"value\":\"15,000+\",\"label\":\"\\u0932\\u093f\\u091f\\u0930 \\u0926\\u0942\\u0927 \\u0926\\u0930\\u0930\\u094b\\u091c\"},{\"value\":\"50+\",\"label\":\"\\u0935\\u093f\\u0924\\u0930\\u0923 \\u0915\\u0930\\u094d\\u092e\\u091a\\u093e\\u0930\\u0940\"}],\"brandBanner\":{\"badge\":\"100% Pure & Farm Fresh\",\"heading\":\"Straight from the Farm to Your Doorstep\",\"description\":\"Every drop of Nitin Dugdhalay Milk is sourced from healthy, well-cared-for cows and buffaloes, chilled and delivered fresh every morning \\u2014 no preservatives, no shortcuts, just pure, wholesome milk for your family.\",\"trustBadges\":[{\"icon\":\"bi-droplet-fill\",\"label\":\"No Adulteration\",\"color\":\"#ea580c\"},{\"icon\":\"bi-snow\",\"label\":\"Chilled & Hygienic\",\"color\":\"#16a34a\"},{\"icon\":\"bi-truck\",\"label\":\"Daily Doorstep Delivery\",\"color\":\"#ea580c\"},{\"icon\":\"bi-award-fill\",\"label\":\"Lab Tested Quality\",\"color\":\"#16a34a\"}]},\"featuresHeading\":\"Why Choose Nitin Dugdhalay Milk\",\"featuresSubheading\":\"From the farm to your family \\u2014 every drop of Nitin Dugdhalay Milk is fresh, pure, and delivered with care.\",\"features\":[{\"icon\":\"bi-flower3\",\"title\":\"Pure Cow Milk\",\"desc\":\"Sourced from healthy, grass-fed cows \\u2014 naturally rich in nutrients, easy to digest, and perfect for the whole family.\",\"color\":\"#16a34a\",\"bg\":\"#dcfce7\"},{\"icon\":\"bi-droplet-half\",\"title\":\"Pure Buffalo Milk\",\"desc\":\"Thick, creamy buffalo milk packed with protein and calcium \\u2014 sourced fresh from trusted local farms every day.\",\"color\":\"#ea580c\",\"bg\":\"#fff3e8\"},{\"icon\":\"bi-snow2\",\"title\":\"Chilled & Hygienically Handled\",\"desc\":\"Milk is chilled immediately after collection and handled hygienically at every step \\u2014 from farm to your doorstep.\",\"color\":\"#16a34a\",\"bg\":\"#dcfce7\"},{\"icon\":\"bi-patch-check-fill\",\"title\":\"No Adulteration, No Preservatives\",\"desc\":\"What comes from the cow or buffalo is exactly what reaches your home \\u2014 no mixing, no chemicals, no shortcuts.\",\"color\":\"#ea580c\",\"bg\":\"#fff3e8\"},{\"icon\":\"bi-truck\",\"title\":\"Fresh Doorstep Delivery, Daily\",\"desc\":\"Our delivery team brings fresh milk to your home every single morning, on time, every time.\",\"color\":\"#16a34a\",\"bg\":\"#dcfce7\"},{\"icon\":\"bi-clipboard2-pulse-fill\",\"title\":\"Lab Tested for Quality\",\"desc\":\"Every batch is checked for purity and quality before it leaves our collection center, so you can drink with confidence.\",\"color\":\"#ea580c\",\"bg\":\"#fff3e8\"}],\"about\":{\"heading\":\"Serving Fresh Milk to Our Community for Over a Decade\",\"paragraph1\":\"Nitin Dugdhalay began as a small family-run milk supply business with a simple promise \\u2014 deliver pure, unadulterated cow and buffalo milk straight to people\'s homes every single morning. Over the years, that promise has grown into a trusted daily service for thousands of households across our region.\",\"paragraph2\":\"Today, Nitin Dugdhalay combines traditional dairy values with modern technology \\u2014 our delivery team uses a smart management system to ensure accurate deliveries, transparent billing, and reliable service, every day of the year.\",\"stats\":[{\"value\":\"10+\",\"label\":\"Years of Trust\"},{\"value\":\"5,000+\",\"label\":\"Happy Families\"},{\"value\":\"15,000+\",\"label\":\"Litres Delivered Daily\"},{\"value\":\"50+\",\"label\":\"Delivery Staff\"}],\"values\":[{\"icon\":\"bi-droplet-fill\",\"color\":\"#ea580c\",\"title\":\"Purity First\",\"desc\":\"No mixing, no preservatives \\u2014 milk delivered exactly as it comes from the source.\"},{\"icon\":\"bi-clock-fill\",\"color\":\"#16a34a\",\"title\":\"Punctual Delivery\",\"desc\":\"Fresh milk at your doorstep at the same time, every single day.\"},{\"icon\":\"bi-people-fill\",\"color\":\"#ea580c\",\"title\":\"Customer First\",\"desc\":\"Transparent billing, easy payment tracking, and friendly support for every family we serve.\"},{\"icon\":\"bi-leaf-fill\",\"color\":\"#16a34a\",\"title\":\"Local & Sustainable\",\"desc\":\"Sourced from local farmers, supporting our community and reducing supply chain waste.\"}]},\"branches\":[{\"name\":\"Nitin Dugdhalay\",\"address\":\"vanrai colony Dhanakawadi 046\",\"phone\":\"+91 98765 43210\",\"timing\":\"5:00 AM \\u2013 9:00 PM (All days)\",\"isHQ\":true}],\"contact\":{\"address\":\"Main Road, Near Bus Stand, Toranmal, Maharashtra 425508\",\"phone\":\"+91 98765 43210\",\"email\":\"info@nitindugdhalay.com\"},\"cta\":{\"heading\":\"Taste the Goodness of Pure Nitin Dugdhalay Milk\",\"description\":\"Log in to your Nitin Dugdhalay account to view deliveries, invoices, and payment history \\u2014 all in one place.\"}}','landing',NULL,'2026-11-27 07:29:14','2026-11-27 07:29:14'),(10,'payment_qr_code','','payment',NULL,'2026-12-03 02:25:37','2026-12-03 02:25:37'),(11,'whatsapp_enabled','0','whatsapp',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(12,'whatsapp_provider','meta','whatsapp',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(13,'whatsapp_access_token','','whatsapp',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(14,'whatsapp_phone_number_id','','whatsapp',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(15,'whatsapp_auth_key','','whatsapp',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(16,'whatsapp_auth_token','','whatsapp',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(17,'whatsapp_phone','','whatsapp',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(18,'whatsapp_tpl_delivery','delivery_completed','whatsapp',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(19,'whatsapp_tpl_bill','bill_generated','whatsapp',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(20,'whatsapp_tpl_reminder','payment_reminder','whatsapp',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(21,'whatsapp_tpl_payment','payment_received','whatsapp',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(22,'whatsapp_tpl_test','hello_world1','whatsapp',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(23,'notify_delivery_complete','1','notifications',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(24,'notify_bill_generated','1','notifications',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(25,'notify_payment_reminder','1','notifications',NULL,'2026-12-03 02:25:43','2026-12-03 02:25:43'),(26,'payment_upi_id','demo@upi','payment',NULL,'2026-12-03 06:24:52','2026-12-03 06:24:52'),(27,'payment_upi_name','','payment',NULL,'2026-12-03 06:24:52','2026-12-03 06:24:52');
/*!40000 ALTER TABLE `system_settings` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(15) DEFAULT NULL,
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','employee','customer') NOT NULL DEFAULT 'customer',
  `status` enum('active','inactive') NOT NULL DEFAULT 'active',
  `fcm_token` varchar(255) DEFAULT NULL,
  `remember_token` varchar(100) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`),
  UNIQUE KEY `users_phone_unique` (`phone`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Admin User','admin@nitindugdhalay.com','9876543210',NULL,'$2y$12$3mCxoyiriCkbAz/LKBs.c.JnzwUMo20hbHVjVk.YtpGTvb3WoY3KW','admin','active',NULL,NULL,'2026-10-21 07:27:31','2026-10-21 07:27:31',NULL),(2,'Raju Delivery','raju@nitindugdhalay.com','9123456789',NULL,'$2y$12$EpikVsQzqjo8l1W7mNIMSeTtZzUFCwzEghfM0xReaDFxWe90xxdcO','employee','active',NULL,NULL,'2026-10-21 07:27:31','2026-10-21 07:27:31',NULL),(3,'Suresh Kumar','suresh@example.com','9111111111',NULL,'$2y$12$zuJt0ns8Yhn2MZ5uWXOWR.xCXKHWjyzF5UG5pzrHrnDOCCWOn/4dm','customer','active',NULL,NULL,'2026-10-21 07:27:32','2026-10-21 07:27:32',NULL),(4,'Priya Sharma','priya@example.com','9222222222',NULL,'$2y$12$0aPuNJSXfDfrC6yar12sa.5vdQxQIJrtRpWVRls15K54MbXQYBv/K','customer','active',NULL,NULL,'2026-10-21 07:27:32','2026-10-21 07:27:32',NULL),(5,'Amit Patel','amit@example.com','9333333333',NULL,'$2y$12$QUZxeNMA4tlyU0/rx9tD9eLGLaYs1sqRiFAeaCZGwhr76njbZvjxe','customer','active',NULL,NULL,'2026-10-21 07:27:33','2026-10-21 07:27:33',NULL),(6,'Dharapale',NULL,'9921604030',NULL,'$2y$12$6sVKtGfdq6QiABXj3zuO0ePo2n3nnj.fTg1sWR7oRzIOhZETOK3Ru','customer','active',NULL,NULL,'2026-12-03 02:00:19','2026-12-03 02:00:19',NULL),(7,'Tushar Deshmukh',NULL,'9356496895',NULL,'$2y$12$5IbrtYfWQs3l8tUp2Ahcdue2SMZn72tlheMsgkhjL62OufaHo8UAK','employee','active',NULL,NULL,'2026-12-03 02:05:36','2026-12-03 02:05:36',NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
DROP TABLE IF EXISTS `personal_access_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `personal_access_tokens` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tokenable_type` varchar(255) NOT NULL,
  `tokenable_id` bigint(20) unsigned NOT NULL,
  `name` text NOT NULL,
  `token` varchar(64) NOT NULL,
  `abilities` text DEFAULT NULL,
  `last_used_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
  KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`,`tokenable_id`),
  KEY `personal_access_tokens_expires_at_index` (`expires_at`)
) ENGINE=InnoDB AUTO_INCREMENT=139 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
DROP TABLE IF EXISTS `sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sessions` (
  `id` varchar(255) NOT NULL,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `payload` longtext NOT NULL,
  `last_activity` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `sessions_user_id_index` (`user_id`),
  KEY `sessions_last_activity_index` (`last_activity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
DROP TABLE IF EXISTS `cache`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cache` (
  `key` varchar(255) NOT NULL,
  `value` mediumtext NOT NULL,
  `expiration` int(11) NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
DROP TABLE IF EXISTS `cache_locks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cache_locks` (
  `key` varchar(255) NOT NULL,
  `owner` varchar(255) NOT NULL,
  `expiration` int(11) NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_locks_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
DROP TABLE IF EXISTS `jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `jobs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `queue` varchar(255) NOT NULL,
  `payload` longtext NOT NULL,
  `attempts` tinyint(3) unsigned NOT NULL,
  `reserved_at` int(10) unsigned DEFAULT NULL,
  `available_at` int(10) unsigned NOT NULL,
  `created_at` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `jobs_queue_index` (`queue`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
DROP TABLE IF EXISTS `job_batches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `job_batches` (
  `id` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `total_jobs` int(11) NOT NULL,
  `pending_jobs` int(11) NOT NULL,
  `failed_jobs` int(11) NOT NULL,
  `failed_job_ids` longtext NOT NULL,
  `options` mediumtext DEFAULT NULL,
  `cancelled_at` int(11) DEFAULT NULL,
  `created_at` int(11) NOT NULL,
  `finished_at` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
DROP TABLE IF EXISTS `failed_jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `failed_jobs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` varchar(255) NOT NULL,
  `connection` text NOT NULL,
  `queue` text NOT NULL,
  `payload` longtext NOT NULL,
  `exception` longtext NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
DROP TABLE IF EXISTS `password_reset_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) NOT NULL,
  `token` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

