/**
 * Packing list generator based on trip type/destination/duration.
 */
const generatePackingList = (options = {}) => {
  const { numDays = 3, tripType = 'general', climate = 'tropical' } = options;

  const baseItems = [
    { group: 'Giấy tờ', items: ['Hộ chiếu/CCCD', 'Bảo hiểm du lịch', 'Bản sao đặt chỗ', 'Tiền mặt và thẻ'] },
    { group: 'Đồ dùng cá nhân', items: ['Bàn chải và kem đánh răng', 'Kem chống nắng', 'Lăn khử mùi', 'Thuốc cá nhân'] },
    { group: 'Thiết bị điện tử', items: ['Điện thoại và sạc', 'Pin dự phòng', 'Máy ảnh (tùy chọn)', 'Ổ cắm chuyển đổi đa năng'] },
  ];

  // Scale clothing to trip length
  const clothingCount = Math.min(numDays, 7);
  const clothing = {
    group: 'Quần áo',
    items: [
      `${clothingCount} áo`,
      `${Math.ceil(clothingCount * 0.7)} quần/váy`,
      `${clothingCount + 1} đồ lót`,
      `${Math.ceil(clothingCount * 0.5)} đôi tất`,
      'Giày đi bộ thoải mái',
      'Đồ ngủ',
    ],
  };

  // Climate-specific
  const climateItems = { group: 'Theo thời tiết', items: [] };
  if (climate === 'tropical' || climate === 'hot') {
    climateItems.items.push('Kính râm', 'Mũ/nón', 'Áo mưa mỏng', 'Đồ bơi');
  } else if (climate === 'cold') {
    climateItems.items.push('Áo khoác ấm', 'Găng tay', 'Khăn quàng', 'Áo giữ nhiệt');
  }

  // Trip type specific
  const typeItems = { group: 'Theo hoạt động', items: [] };
  if (tripType === 'beach') {
    typeItems.items.push('Khăn tắm biển', 'Dép đi biển', 'Đồ lặn (tùy chọn)');
  } else if (tripType === 'hiking') {
    typeItems.items.push('Giày leo núi', 'Ba lô', 'Bình nước', 'Bộ sơ cứu');
  } else if (tripType === 'business') {
    typeItems.items.push('Trang phục công sở', 'Máy tính xách tay', 'Danh thiếp');
  }

  const list = [...baseItems, clothing, climateItems];
  if (typeItems.items.length > 0) list.push(typeItems);

  return list;
};

module.exports = { generatePackingList };
