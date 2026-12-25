// Bài nghe viết chính tả. Dấu | ngăn các cụm đọc cho bé viết.
// Âm thanh nằm ở am-thanh/<id>.mp3 (cả bài) và am-thanh/<id>-<số cụm>.mp3; sửa chữ thì tạo lại bằng tools/nghe-viet/tao-giong.py.
export const BAI = [
  { id: 'vuon-cua-ba', ten: 'Vườn của bà', loi: 'Sau nhà,|bà em trồng|một vườn rau.|Luống cải xanh mướt,|giàn mướp nở hoa vàng.|Buổi sáng,|em cùng bà|bắt sâu, tưới nước.|Em rất yêu|khu vườn nhỏ ấy.' },
  { id: 'chu-meo-mun', ten: 'Chú mèo Mun', loi: 'Nhà em nuôi|một chú mèo|tên là Mun.|Bộ lông của Mun|đen và mượt như nhung.|Đôi mắt chú|tròn xoe, xanh biếc.|Mỗi khi em đi học về,|Mun lại chạy ra|dụi đầu vào chân em.' },
  { id: 'gio-ra-choi', ten: 'Giờ ra chơi', loi: 'Tiếng trống vang lên,|các bạn ùa ra sân.|Bạn trai đá cầu,|bạn gái nhảy dây.|Dưới gốc bàng,|mấy bạn đang đọc truyện.|Sân trường rộn rã|tiếng cười.' },
  { id: 'con-mua-rao', ten: 'Cơn mưa rào', loi: 'Mây đen kéo đến|che kín bầu trời.|Gió thổi mạnh,|cây cối nghiêng ngả.|Rồi mưa ào ào|đổ xuống.|Mưa tạnh,|trời lại trong xanh,|lá cây sạch bóng.' },
  { id: 'co-giao-em', ten: 'Cô giáo em', loi: 'Cô giáo em|tên là Ngọc.|Giọng cô ấm áp,|nét chữ của cô rất đẹp.|Cô dạy chúng em|đọc, viết, làm toán.|Cả lớp ai cũng|kính yêu cô.' },
  { id: 'chiec-cap-moi', ten: 'Chiếc cặp mới', loi: 'Đầu năm học,|mẹ mua cho em|một chiếc cặp màu xanh.|Cặp có hai ngăn rộng|để đựng sách vở.|Em luôn giữ gìn|chiếc cặp cẩn thận.|Tối nào em cũng|soạn sách vào cặp.' },
  { id: 'canh-dieu', ten: 'Cánh diều', loi: 'Chiều hè lộng gió,|Nam cùng các bạn|ra đê thả diều.|Cánh diều no gió,|bay cao dần.|Tiếng sáo diều|vang lên vi vu.|Cả nhóm nhìn theo|và reo lên thích thú.' },
  { id: 'bua-com-toi', ten: 'Bữa cơm tối', loi: 'Buổi tối,|cả nhà em quây quần|bên mâm cơm.|Bố kể chuyện vui,|bà gắp cho em|miếng cá ngon nhất.|Em thấy bữa cơm|thật ấm cúng.' },
].map((b) => ({ ...b, cum: b.loi.split('|'), loi: b.loi.replaceAll('|', ' ') }));
