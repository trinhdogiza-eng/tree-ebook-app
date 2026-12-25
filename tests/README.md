# Kiểm thử tự động Tree Ebook

Bộ kiểm thử chạy app thật trong trình duyệt Chromium (cỡ máy tính và cỡ điện thoại), không cần máy chủ hay mạng:
trang app được phục vụ thẳng từ thư mục repo, còn các thư viện CDN (epub.js, JSZip, pdf.js) lấy từ `node_modules`.

```bash
cd tests
npm ci
npx playwright install chromium   # chỉ lần đầu
npx playwright test               # chạy tất cả
npx playwright test -g "lật"      # chỉ chạy bài có chữ "lật"
```

Đang kiểm tra:

- Mở app không có lỗi JavaScript; thêm EPUB; mở sách đọc được.
- Lật tới/lui không trôi trang (cả 3 hiệu ứng: trượt, lật giấy, lật giấy 3D), sang chương kế rồi quay lại.
- Đóng sách, tải lại trang: về đúng trang đang đọc. Đổi cỡ chữ: vẫn ở đoạn đang đọc.
- Lõi xếp chữ tiếng Việt (`js/typeset.js`): mọi đoạn được xếp, chữ giữ nguyên, không để dấu câu/gạch thoại/ngoặc sai chỗ, tránh dòng cuối 1 chữ.
- Trước khi phát hành: `APP_BUILD` (js/app.js) trùng `CACHE` (sw.js), mọi tệp cần cho chế độ ngoại tuyến đều có.
- Nhật ký lỗi ghi lại lỗi và xoá token, email.
- Trang Tử vi & số đẹp (`tu-vi/`, kiểm thử `so-dep.spec.js`): âm lịch, can chi, mệnh, cung Bát trạch đúng các mốc đã biết; chấm điểm số điện thoại, biển số không lỗi.
- Trang ôn tập lớp 2 (`lop-2/`, kiểm thử `lop-2.spec.js`): tính lại đáp án của hơn 20.000 câu tạo ngẫu nhiên, làm hết mọi mảng, báo cáo mảng yếu, nghe viết đủ tệp âm thanh, AI chấm ảnh (`may-chu/cham-chinh-ta`) với câu trả lời giả lập.

GitHub Actions chạy bộ này cho mỗi PR (`.github/workflows/kiem-thu.yml`).
