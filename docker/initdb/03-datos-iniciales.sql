--
-- PostgreSQL database dump
--

\restrict 5Yy1BHHlH1iaFahO3f9G0xJgcz4XEOyXZJt036NQdQpXZaddhSHAYgloBpSCFa8

-- Dumped from database version 16.16
-- Dumped by pg_dump version 16.16

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: comentarios; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: mesas; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: pedidos; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (145, '3', NULL, 'abierto', 10040.00, '2026-11-30 21:30:22.117056+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (157, '9', 'Test', 'abierto', 10040.00, '2026-11-30 21:30:36.369879+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (1, '3', 'Ana', 'abierto', 13980.00, '2026-11-30 18:18:00.576214+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (2, '1', 'Beto', 'abierto', 20100.00, '2026-11-30 18:18:00.66191+00', 1);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (3, '7', 'Caro', 'abierto', 11140.00, '2026-11-30 18:18:00.741651+00', 7);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (4, '2', 'Dani', 'preparando', 5740.00, '2026-11-30 18:18:00.822615+00', 2);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (5, '9', 'Test', 'abierto', 10040.00, '2026-11-30 18:18:05.991794+00', 9);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (19, '3', NULL, 'abierto', 10040.00, '2026-11-30 20:19:55.52082+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (20, NULL, NULL, 'abierto', 5020.00, '2026-11-30 20:19:55.621234+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (32, '3', NULL, 'abierto', 10040.00, '2026-11-30 20:22:36.464953+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (33, NULL, NULL, 'abierto', 5020.00, '2026-11-30 20:22:36.589339+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (40, '3', NULL, 'abierto', 10040.00, '2026-11-30 20:24:05.70832+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (41, NULL, NULL, 'abierto', 5020.00, '2026-11-30 20:24:05.826527+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (53, '3', NULL, 'abierto', 10040.00, '2026-11-30 20:26:14.408644+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (54, NULL, NULL, 'abierto', 5020.00, '2026-11-30 20:26:14.555646+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (61, '3', NULL, 'abierto', 10040.00, '2026-11-30 20:31:31.71014+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (62, NULL, NULL, 'abierto', 5020.00, '2026-11-30 20:31:31.827916+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (75, '3', NULL, 'abierto', 10040.00, '2026-11-30 20:35:13.714258+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (76, NULL, NULL, 'abierto', 5020.00, '2026-11-30 20:35:13.836216+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (83, '3', NULL, 'abierto', 10040.00, '2026-11-30 20:40:08.376926+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (84, NULL, NULL, 'abierto', 5020.00, '2026-11-30 20:40:08.468261+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (97, '3', NULL, 'abierto', 10040.00, '2026-11-30 20:45:32.278122+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (98, NULL, NULL, 'abierto', 5020.00, '2026-11-30 20:45:32.387503+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (105, '3', NULL, 'abierto', 10040.00, '2026-11-30 20:59:54.754515+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (106, NULL, NULL, 'abierto', 5020.00, '2026-11-30 20:59:54.836655+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (113, '3', NULL, 'abierto', 10040.00, '2026-11-30 21:00:03.316624+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (114, NULL, NULL, 'abierto', 5020.00, '2026-11-30 21:00:03.418757+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (146, NULL, NULL, 'abierto', 5020.00, '2026-11-30 21:30:22.675204+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (147, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:30:24.647805+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (148, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:30:25.113001+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (149, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:30:25.592062+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (150, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:30:26.07479+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (151, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:30:26.566547+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (121, '3', NULL, 'abierto', 10040.00, '2026-11-30 21:06:13.485432+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (122, NULL, NULL, 'abierto', 5020.00, '2026-11-30 21:06:13.552447+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (152, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:30:26.581023+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (129, '3', NULL, 'abierto', 10040.00, '2026-11-30 21:11:35.49039+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (130, NULL, NULL, 'abierto', 5020.00, '2026-11-30 21:11:36.008647+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (137, '3', NULL, 'abierto', 10040.00, '2026-11-30 21:13:04.093895+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (138, NULL, NULL, 'abierto', 5020.00, '2026-11-30 21:13:04.683337+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (78, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:35:18.008289+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (7, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 19:56:57.469644+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (8, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 19:56:58.345687+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (9, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 19:56:59.206574+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (10, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 19:57:00.046158+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (11, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 19:57:00.862948+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (12, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 19:57:00.902035+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (13, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:03:11.995959+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (14, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:03:12.855897+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (15, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:03:13.670717+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (16, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:03:14.539808+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (17, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:03:15.348154+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (18, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:03:15.388839+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (21, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:20:02.15336+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (22, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:20:03.045387+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (23, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:20:03.913514+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (24, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:20:04.754929+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (25, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:20:05.563187+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (26, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:20:05.604902+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (27, '3', 'Ana', 'abierto', 13980.00, '2026-11-30 20:20:51.694787+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (28, '1', 'Beto', 'abierto', 20100.00, '2026-11-30 20:20:51.803769+00', 1);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (29, '7', 'Caro', 'abierto', 11140.00, '2026-11-30 20:20:51.883563+00', 7);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (30, '2', 'Dani', 'preparando', 5740.00, '2026-11-30 20:20:51.966448+00', 2);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (31, '9', 'Test', 'abierto', 10040.00, '2026-11-30 20:20:55.043507+00', 9);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (34, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:22:40.022451+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (35, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:22:40.853237+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (36, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:22:41.683636+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (37, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:22:42.527305+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (38, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:22:46.478517+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (39, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:22:46.516912+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (42, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:24:09.092437+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (43, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:24:09.970463+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (44, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:24:10.791511+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (45, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:24:11.596326+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (46, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:24:12.401486+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (47, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:24:12.447032+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (48, '3', 'Ana', 'abierto', 13980.00, '2026-11-30 20:25:33.970099+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (49, '1', 'Beto', 'abierto', 20100.00, '2026-11-30 20:25:34.04269+00', 1);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (50, '7', 'Caro', 'abierto', 11140.00, '2026-11-30 20:25:34.120221+00', 7);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (51, '2', 'Dani', 'preparando', 5740.00, '2026-11-30 20:25:34.197443+00', 2);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (52, '9', 'Test', 'abierto', 10040.00, '2026-11-30 20:25:36.309305+00', 9);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (55, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:26:17.847227+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (56, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:26:18.611563+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (57, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:26:19.319522+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (58, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:26:19.972808+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (59, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:26:20.592473+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (60, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:26:20.630123+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (63, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:31:38.246188+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (64, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:31:39.1123+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (65, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:31:39.982644+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (66, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:31:40.782481+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (67, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:31:41.459638+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (68, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:31:41.502345+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (69, '3', 'Ana', 'abierto', 13980.00, '2026-11-30 20:34:12.853529+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (70, '1', 'Beto', 'abierto', 20100.00, '2026-11-30 20:34:12.956601+00', 1);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (71, '7', 'Caro', 'abierto', 11140.00, '2026-11-30 20:34:13.032958+00', 7);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (72, '2', 'Dani', 'preparando', 5740.00, '2026-11-30 20:34:13.108849+00', 2);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (73, '9', 'Test', 'abierto', 10040.00, '2026-11-30 20:34:15.556537+00', 9);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (77, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:35:17.129811+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (79, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:35:18.82283+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (115, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:00:05.377349+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (116, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:00:05.910371+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (117, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:00:06.369958+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (118, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:00:06.836734+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (119, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:00:07.31144+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (120, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:00:07.321229+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (123, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:06:15.527991+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (124, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:06:15.999796+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (125, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:06:16.496259+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (126, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:06:16.969884+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (127, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:06:17.44214+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (80, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:35:19.491793+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (81, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:35:20.11069+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (82, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:35:20.147431+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (85, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:40:10.340872+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (86, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:40:10.786299+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (87, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:40:11.238424+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (88, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:40:11.679908+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (89, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:40:12.10988+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (90, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:40:12.123751+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (91, '3', 'Ana', 'abierto', 13980.00, '2026-11-30 20:44:09.119289+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (92, '1', 'Beto', 'abierto', 20100.00, '2026-11-30 20:44:09.185669+00', 1);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (93, '7', 'Caro', 'abierto', 11140.00, '2026-11-30 20:44:09.258539+00', 7);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (94, '2', 'Dani', 'preparando', 5740.00, '2026-11-30 20:44:09.333474+00', 2);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (95, '9', 'Test', 'abierto', 10040.00, '2026-11-30 20:44:11.286559+00', 9);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (99, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:45:34.26183+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (100, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:45:34.742341+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (101, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:45:35.223802+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (102, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:45:35.700907+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (103, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:45:36.197112+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (104, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:45:36.209074+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (107, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:59:56.843896+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (108, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:59:57.309433+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (109, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 20:59:57.805526+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (110, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:59:58.293606+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (111, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:59:58.769741+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (112, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 20:59:58.779083+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (128, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:06:17.453705+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (131, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:11:37.976621+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (132, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:11:38.456777+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (133, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:11:38.91708+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (134, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:11:39.448503+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (135, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:11:39.899172+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (136, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:11:39.909987+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (139, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:13:06.536962+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (140, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:13:07.031421+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (141, '3', 'Cliente de prueba', 'preparando', 0.00, '2026-11-30 21:13:07.585945+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (142, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:13:08.047061+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (143, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:13:08.50597+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (144, '3', 'Cliente de prueba', 'abierto', 0.00, '2026-11-30 21:13:08.516368+00', 3);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (153, '3', 'Ana', 'abierto', 13980.00, '2026-11-30 21:30:34.221208+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (154, '1', 'Beto', 'abierto', 20100.00, '2026-11-30 21:30:34.293316+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (155, '7', 'Caro', 'abierto', 11140.00, '2026-11-30 21:30:34.370586+00', NULL);
INSERT INTO public.pedidos (id, mesa, cliente, estado, total, creado_en, mesa_id) VALUES (156, '2', 'Dani', 'preparando', 5740.00, '2026-11-30 21:30:34.441435+00', NULL);


--
-- Data for Name: productos; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (1, 'Espresso Pocillo Brasil', 'espresso', 'Brasil', 'Pocillo', 18, 2500.00, 140.00, '18 g de café Brasil. Acidez baja, cuerpo denso, notas de avellana.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (2, 'Espresso Mediano Brasil', 'espresso', 'Brasil', 'Mediano', 27, 2500.00, 140.00, '27 g de café Brasil. Acidez baja, cuerpo denso, notas de avellana.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (3, 'Espresso Taza grande Brasil', 'espresso', 'Brasil', 'Taza grande', 36, 2500.00, 140.00, '36 g de café Brasil. Acidez baja, cuerpo denso, notas de avellana.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (4, 'Espresso Pocillo Colombia', 'espresso', 'Colombia', 'Pocillo', 18, 2500.00, 180.00, '18 g de café Colombia. Acidez media, cuerpo equilibrado, notas cítricas y florales.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (5, 'Espresso Mediano Colombia', 'espresso', 'Colombia', 'Mediano', 27, 2500.00, 180.00, '27 g de café Colombia. Acidez media, cuerpo equilibrado, notas cítricas y florales.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (6, 'Espresso Taza grande Colombia', 'espresso', 'Colombia', 'Taza grande', 36, 2500.00, 180.00, '36 g de café Colombia. Acidez media, cuerpo equilibrado, notas cítricas y florales.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (7, 'Espresso Pocillo Etiopía', 'espresso', 'Etiopía', 'Pocillo', 18, 2500.00, 240.00, '18 g de café Etiopía. Acidez muy viva, cuerpo ligero, notas frutales.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (8, 'Espresso Mediano Etiopía', 'espresso', 'Etiopía', 'Mediano', 27, 2500.00, 240.00, '27 g de café Etiopía. Acidez muy viva, cuerpo ligero, notas frutales.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (9, 'Espresso Taza grande Etiopía', 'espresso', 'Etiopía', 'Taza grande', 36, 2500.00, 240.00, '36 g de café Etiopía. Acidez muy viva, cuerpo ligero, notas frutales.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (10, 'Filtrado Pocillo Brasil', 'filtrado', 'Brasil', 'Pocillo', 6, 3200.00, 140.00, '6 g de café Brasil. Acidez baja, cuerpo denso, notas de avellana.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (11, 'Filtrado Mediano Brasil', 'filtrado', 'Brasil', 'Mediano', 15, 3200.00, 140.00, '15 g de café Brasil. Acidez baja, cuerpo denso, notas de avellana.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (12, 'Filtrado Taza grande Brasil', 'filtrado', 'Brasil', 'Taza grande', 25, 3200.00, 140.00, '25 g de café Brasil. Acidez baja, cuerpo denso, notas de avellana.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (13, 'Filtrado Pocillo Colombia', 'filtrado', 'Colombia', 'Pocillo', 6, 3200.00, 180.00, '6 g de café Colombia. Acidez media, cuerpo equilibrado, notas cítricas y florales.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (14, 'Filtrado Mediano Colombia', 'filtrado', 'Colombia', 'Mediano', 15, 3200.00, 180.00, '15 g de café Colombia. Acidez media, cuerpo equilibrado, notas cítricas y florales.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (15, 'Filtrado Taza grande Colombia', 'filtrado', 'Colombia', 'Taza grande', 25, 3200.00, 180.00, '25 g de café Colombia. Acidez media, cuerpo equilibrado, notas cítricas y florales.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (16, 'Filtrado Pocillo Etiopía', 'filtrado', 'Etiopía', 'Pocillo', 6, 3200.00, 240.00, '6 g de café Etiopía. Acidez muy viva, cuerpo ligero, notas frutales.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (17, 'Filtrado Mediano Etiopía', 'filtrado', 'Etiopía', 'Mediano', 15, 3200.00, 240.00, '15 g de café Etiopía. Acidez muy viva, cuerpo ligero, notas frutales.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (18, 'Filtrado Taza grande Etiopía', 'filtrado', 'Etiopía', 'Taza grande', 25, 3200.00, 240.00, '25 g de café Etiopía. Acidez muy viva, cuerpo ligero, notas frutales.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (19, 'Muffin de chocolate', 'pasteleria', NULL, NULL, NULL, 2500.00, 0.00, 'Muffin recién horneado con chips de chocolate.', true);
INSERT INTO public.productos (id, nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion, activo) VALUES (20, 'Porción de torta selva negra', 'pasteleria', NULL, NULL, NULL, 4200.00, 0.00, 'Porción de torta selva negra con crema y cereza.', true);


--
-- Data for Name: pedido_items; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (1, 1, 4, 2, 5740.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (2, 1, 19, 1, 2500.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (3, 2, 12, 3, 6700.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (4, 3, 9, 1, 11140.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (5, 4, 4, 1, 5740.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (6, 5, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (8, 19, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (9, 20, 1, 1, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (10, 27, 4, 2, 5740.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (11, 27, 19, 1, 2500.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (12, 28, 12, 3, 6700.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (13, 29, 9, 1, 11140.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (14, 30, 4, 1, 5740.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (15, 31, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (16, 32, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (17, 33, 1, 1, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (18, 40, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (19, 41, 1, 1, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (20, 48, 4, 2, 5740.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (21, 48, 19, 1, 2500.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (22, 49, 12, 3, 6700.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (23, 50, 9, 1, 11140.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (24, 51, 4, 1, 5740.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (25, 52, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (26, 53, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (27, 54, 1, 1, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (28, 61, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (29, 62, 1, 1, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (30, 69, 4, 2, 5740.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (31, 69, 19, 1, 2500.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (32, 70, 12, 3, 6700.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (33, 71, 9, 1, 11140.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (34, 72, 4, 1, 5740.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (35, 73, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (37, 75, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (38, 76, 1, 1, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (39, 83, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (40, 84, 1, 1, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (41, 91, 4, 2, 5740.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (42, 91, 19, 1, 2500.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (43, 92, 12, 3, 6700.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (44, 93, 9, 1, 11140.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (45, 94, 4, 1, 5740.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (46, 95, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (48, 97, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (49, 98, 1, 1, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (50, 105, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (51, 106, 1, 1, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (52, 113, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (53, 114, 1, 1, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (54, 121, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (55, 122, 1, 1, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (56, 129, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (57, 130, 1, 1, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (58, 137, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (59, 138, 1, 1, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (60, 145, 1, 2, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (61, 146, 1, 1, 5020.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (62, 153, 4, 2, 5740.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (63, 153, 19, 1, 2500.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (64, 154, 12, 3, 6700.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (65, 155, 9, 1, 11140.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (66, 156, 4, 1, 5740.00);
INSERT INTO public.pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES (67, 157, 1, 2, 5020.00);


--
-- Data for Name: usuarios; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.usuarios (id, username, password, rol, nombre, creado_en) VALUES (1, 'admin', '$2a$12$F0v6LoK62Kb7XgxOlcfg2uqu8vRWnDZmFbgHEKFRz4iNdBBAb22iC', 'admin', 'Administración', '2026-11-30 17:57:55.382704+00');
INSERT INTO public.usuarios (id, username, password, rol, nombre, creado_en) VALUES (2, 'valentina', '$2a$12$i8BTov59aTTMy.ExvOLlheAC1NG0VZ27I3iDMW4pil9XEB1WewFHO', 'admin', 'Valentina', '2026-11-30 17:57:55.797926+00');
INSERT INTO public.usuarios (id, username, password, rol, nombre, creado_en) VALUES (3, 'barista', '$2a$12$DovHuuMJVUHw8jdVKRNM/.5iDG1T9bcLR36BVys6Zvl9sdIDyEMrq', 'barista', 'Barista', '2026-11-30 17:57:56.193254+00');
INSERT INTO public.usuarios (id, username, password, rol, nombre, creado_en) VALUES (4, 'mozo', '$2a$12$PIQMkW8C7PH86lX0c9m1OOmriReyZ283Pc4/i0cN10mWxD0md1g2.', 'mozo', 'Mozo de sala', '2026-11-30 17:57:56.633647+00');
INSERT INTO public.usuarios (id, username, password, rol, nombre, creado_en) VALUES (5, 'cliente', '$2a$12$5DZMsMtu6IxDWhg9LWlN.e/R1zolmhTNPJD3/5u0ioI85dIY5OLdK', 'cliente', 'Cliente', '2026-11-30 17:57:57.018803+00');
INSERT INTO public.usuarios (id, username, password, rol, nombre, creado_en) VALUES (21, 'graphql_admin', '$2a$12$xEQCyHpUVjMcK.d.p921.e6IpopbJe.lR175jpeVcoI5jInkIyjpi', 'admin', 'Usuario GraphQL', '2026-11-30 19:52:19.753996+00');
INSERT INTO public.usuarios (id, username, password, rol, nombre, creado_en) VALUES (23, 'graphql_mozo', '$2a$12$AjSnSA4d1CrWzOhcjDwdouy1geUBf.li8rxEa10b2bCSwpCpigVe2', 'mozo', 'Usuario GraphQL', '2026-11-30 19:52:24.488705+00');
INSERT INTO public.usuarios (id, username, password, rol, nombre, creado_en) VALUES (24, 'graphql_cliente', '$2a$12$WhSln2X.9I/rqu3wIKlkgu8FTYxk6.ccxa/RLo.ddFSp7PW7HqmPi', 'cliente', 'Usuario GraphQL', '2026-11-30 19:52:25.289315+00');
INSERT INTO public.usuarios (id, username, password, rol, nombre, creado_en) VALUES (22, 'graphql_barista', '$2a$12$pQLe5XC7xl8i3hHpFPuYqODxgMEmmTxsSq6n9vcl3sbEtoyPvRUPG', 'barista', 'Usuario GraphQL', '2026-11-30 19:52:21.809271+00');
INSERT INTO public.usuarios (id, username, password, rol, nombre, creado_en) VALUES (6, 'func_admin', '$2a$12$Fgc2VVZpAQAoLyC61csUHudhKfU21zhcbhD2BJSU1ONkfYTwN.cHe', 'admin', 'Usuario de prueba', '2026-11-30 18:17:54.171911+00');
INSERT INTO public.usuarios (id, username, password, rol, nombre, creado_en) VALUES (7, 'func_barista', '$2a$12$h2zMmAa5hYuwglu5ckBRgeZaCj5nmHaCD.H0bWPVcXNV3jS2U6c7S', 'barista', 'Usuario de prueba', '2026-11-30 18:17:55.55125+00');
INSERT INTO public.usuarios (id, username, password, rol, nombre, creado_en) VALUES (8, 'func_mal', '$2a$12$6rNMzM1nR1Vd1YKq9woJge3b3CF942rcHv8yEdwXspY93l6uskuqS', 'barista', 'Usuario de prueba', '2026-11-30 18:17:56.889713+00');
INSERT INTO public.usuarios (id, username, password, rol, nombre, creado_en) VALUES (9, 'func_logout', '$2a$12$1G.OBxgdiFrZTnV89NThnejTCKQ2lW5znQo.WncsPepe./DVcHLnS', 'mozo', 'Usuario de prueba', '2026-11-30 18:17:58.267152+00');


--
-- Name: comentarios_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.comentarios_id_seq', 1, false);


--
-- Name: mesas_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.mesas_id_seq', 20, true);


--
-- Name: pedido_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pedido_items_id_seq', 68, true);


--
-- Name: pedidos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pedidos_id_seq', 158, true);


--
-- Name: productos_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.productos_id_seq', 1980, true);


--
-- Name: usuarios_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.usuarios_id_seq', 228, true);


--
-- PostgreSQL database dump complete
--

\unrestrict 5Yy1BHHlH1iaFahO3f9G0xJgcz4XEOyXZJt036NQdQpXZaddhSHAYgloBpSCFa8
