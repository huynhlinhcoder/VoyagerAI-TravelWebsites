const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
	{
		user: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			required: true,
			index: true,
		},
		type: {
			type: String,
			enum: ['price_drop', 'booking', 'payment', 'review', 'event', 'system'],
			required: true,
		},
		channel: {
			type: String,
			enum: ['in_app', 'email', 'both'],
			default: 'in_app',
			index: true,
		},
		title: { type: String, required: true, trim: true, maxlength: 160 },
		message: { type: String, required: true, trim: true, maxlength: 1000 },
		link: { type: String, trim: true, maxlength: 500, default: '' },
		readAt: { type: Date, default: null },
		metadata: { type: mongoose.Schema.Types.Mixed, default: undefined },
	},
	{ timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, readAt: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
