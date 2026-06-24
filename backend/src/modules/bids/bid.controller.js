const bidService = require('./bid.service');
const { AppError } = require('../../middleware/errorHandler');

const place = async (req, res, next) => {
  try {
    const amount = parseFloat(req.body.amount);
    if (!amount || amount <= 0 || isNaN(amount)) throw new AppError('Invalid bid amount', 400);
    const bid = await bidService.placeBid(
      { auctionId: req.params.id, userId: req.user.id, amount },
      req.app.get('io')
    );
    res.status(201).json({ bid });
  } catch (err) { next(err); }
};

const history = async (req, res, next) => {
  try {
    const bids = await bidService.getBidHistory(req.params.id);
    res.json({ bids });
  } catch (err) { next(err); }
};

const myBids = async (req, res, next) => {
  try {
    const bids = await bidService.getUserBids(req.user.id);
    res.json({ bids });
  } catch (err) { next(err); }
};

module.exports = { place, history, myBids };
