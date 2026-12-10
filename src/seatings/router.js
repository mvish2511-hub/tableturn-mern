'use strict';
const express = require('express');
const { z } = require('zod');
const { parse } = require('../validate');

const seatBody = z.object({
  partyId: z.string().min(1),
  table: z.string().min(1),
});

function makeSeatingRouter(service) {
  const router = express.Router();

  router.post('/seatings', async (req, res) => {
    res.status(201).json(await service.seat(parse(seatBody, req.body)));
  });

  router.post('/seatings/:seatingId/leave', async (req, res) => {
    res.json(await service.leave(req.params.seatingId));
  });

  router.post('/seatings/:seatingId/clear', async (req, res) => {
    res.json(await service.clear(req.params.seatingId));
  });

  return router;
}

module.exports = { makeSeatingRouter };
