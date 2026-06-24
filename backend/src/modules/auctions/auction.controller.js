const { validationResult } = require('express-validator');
const service = require('./auction.service');

const list = async (req, res, next) => {
  try {
    const auctions = await service.listAuctions(req.query);
    res.json({ auctions });
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const auction = await service.getAuctionById(req.params.id);
    res.json({ auction });
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const auction = await service.createAuction({
      motorcycle: req.body.motorcycle,
      auction:    req.body.auction,
      userId:     req.user.id,
    });
    res.status(201).json({ auction });
  } catch (err) { next(err); }
};

const updateStatus = async (req, res, next) => {
  try {
    const auction = await service.updateAuctionStatus(req.params.id, req.body.status);
    res.json({ auction });
  } catch (err) { next(err); }
};

module.exports = { list, getOne, create, updateStatus };
