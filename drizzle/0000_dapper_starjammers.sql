CREATE TABLE `portal_users` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`role` text NOT NULL,
	`house` text,
	`active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `portal_users_email_unique` ON `portal_users` (`email`);--> statement-breakpoint
CREATE TABLE `professionals` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`house` text NOT NULL,
	`unit` text NOT NULL,
	`sprint` integer DEFAULT 1 NOT NULL,
	`progress` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'Não iniciado' NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
INSERT INTO `portal_users` (`id`,`name`,`email`,`role`,`house`,`active`) VALUES
('seed-user-1','Rennan Silva','admin@agromax.com.br','Administrador Geral',NULL,1),
('seed-user-2','Supervisor de Serviços','supervisor@agromax.com.br','Supervisor','ANA',1);
--> statement-breakpoint
INSERT INTO `professionals` (`id`,`name`,`house`,`unit`,`sprint`,`progress`,`status`,`active`) VALUES
('seed-prof-1','João Vitor Serrão Ramos','ANA','Ananindeua',3,72,'Em andamento',1),
('seed-prof-2','Matheus Felipe da Costa de Paiva (Desligado)','ANA','Ananindeua',1,0,'Desligado',0),
('seed-prof-3','Matheus Nascimento Monteiro','ANA','Ananindeua',1,0,'Não iniciado',1),
('seed-prof-4','Roberth Henrique Baia Farias','ANA','Ananindeua',3,68,'Em andamento',1),
('seed-prof-5','Jardel Oliveira Lima','ANA','Ananindeua',4,81,'No prazo',1),
('seed-prof-6','Antonio Jurandir de Souza Santos (Desligado)','PGM','Paragominas',1,0,'Desligado',0),
('seed-prof-7','Antonio Ruan da Silva Pacífico','PGM','Paragominas',4,76,'No prazo',1),
('seed-prof-8','Iago Ferreira de Oliveira','PGM','Paragominas',1,0,'Não iniciado',1),
('seed-prof-9','Jhonatan Barros Messias','PGM','Paragominas',3,61,'Atenção',1),
('seed-prof-10','Ricardo Santos Linhares','PGM','Paragominas',1,0,'Não iniciado',1),
('seed-prof-11','Rodrigo Nascimento da Silva','PGM','Paragominas',1,0,'Não iniciado',1),
('seed-prof-12','Thalya Mel Dourado Acelino (Desligado)','PGM','Paragominas',1,0,'Desligado',0),
('seed-prof-13','Ygor Samir Cunha Peniche','PGM','Paragominas',1,0,'Não iniciado',1),
('seed-prof-14','Kaua Jander Costa Alves','PGM','Paragominas',1,0,'Não iniciado',1),
('seed-prof-15','Douglas Henrique dos Santos','STM','Santarém',2,47,'Atenção',1),
('seed-prof-16','Eduardo Pablo da Conceição Sousa','STM','Santarém',1,0,'Não iniciado',1),
('seed-prof-17','Vitor Daniel Mesquita da Silveira','STM','Santarém',1,0,'Não iniciado',1),
('seed-prof-18','Willelis Gama Oliveira (Benefício)','STM','Santarém',1,0,'Benefício',1),
('seed-prof-19','Danilo Souza Soares','TAI','Tailândia',4,84,'No prazo',1),
('seed-prof-20','Fernando Sousa de Almeida','TAI','Tailândia',3,70,'Em andamento',1),
('seed-prof-21','Leonardo Pire Martinez','TAI','Tailândia',1,0,'Não iniciado',1),
('seed-prof-22','Leocarlos Silva Conceição','TAI','Tailândia',1,0,'Não iniciado',1);
