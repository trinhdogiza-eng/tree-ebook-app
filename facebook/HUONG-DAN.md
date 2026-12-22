# Tự động đăng bài lên Page Facebook của Tree Ebook

## Cách hoạt động

1. Claude soạn bài nháp, mỗi bài là một tệp trong `facebook/bai-dang/`, gửi lên dưới dạng Pull Request.
2. Bạn đọc bài trong PR, sửa nếu muốn, rồi bấm **Merge**. Merge nghĩa là bạn đã duyệt.
3. Mỗi giờ, GitHub tự kiểm tra: bài nào đã duyệt và đến giờ (`dang_luc`, giờ Việt Nam) thì đăng lên Page,
   rồi chuyển bài đó sang `facebook/da-dang/`.

Chưa có mã truy cập Page thì GitHub chỉ chạy thử, không đăng gì.

## Việc bạn cần làm một lần (khoảng 15 phút)

Bạn tự gõ mật khẩu và mã ở các trang Meta/GitHub. **Đừng dán mã truy cập vào chat.**

### Bước 1: Tạo Meta App
1. Vào https://developers.facebook.com, đăng nhập bằng tài khoản Facebook đang quản trị Page.
2. Bấm **My Apps → Create App**. Đặt tên (ví dụ "Tree Ebook Poster").
3. Khi được hỏi mục đích, chọn loại cho phép **quản lý Page** (Manage everything on your Page / Other → Business). Bấm tạo.

App để ở chế độ phát triển (Development) là đủ, vì chỉ đăng lên Page của chính bạn.

### Bước 2: Lấy mã truy cập Page không hết hạn
1. Mở https://developers.facebook.com/tools/explorer
2. Ô **Meta App**: chọn app vừa tạo.
3. Ô **User or Page**: chọn **Get User Access Token**, tích 3 quyền:
   `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`. Bấm **Generate Access Token** và cho phép.
4. Bấm biểu tượng chữ **i** cạnh mã → **Open in Access Token Tool** → bấm **Extend Access Token**.
   Chép mã dài mới hiện ra.
5. Quay lại Explorer, dán mã dài đó vào ô Access Token, gõ `me/accounts` vào ô truy vấn rồi bấm **Submit**.
6. Trong kết quả, tìm đúng Page của bạn và chép 2 thứ: `id` (mã Page) và `access_token` (mã truy cập Page).
   Mã Page lấy theo cách này không hết hạn.

### Bước 3: Cất mã vào GitHub (an toàn, không ai đọc lại được)
1. Mở https://github.com/trinhdogiza-eng/tree-ebook-app/settings/secrets/actions
2. Bấm **New repository secret**: tên `FB_PAGE_TOKEN`, giá trị là `access_token` ở bước 2.6.
   Mã Page Tree Ebook (104643061023497) đã có sẵn trong lịch chạy; chỉ khi đổi sang Page khác mới cần thêm secret `FB_PAGE_ID`.
3. Thử ngay: vào tab **Actions → Đăng Facebook → Run workflow**. Nếu chạy xanh là xong.

## Bài tử vi 12 con giáp hằng ngày

Mỗi ngày từ 13:00 giờ Việt Nam (chậm nhất trước 17h), GitHub tự đăng trước bài tử vi cho ngày hôm sau: ảnh tổng hợp 12 con giáp và nội dung chữ
(sao sự nghiệp, tài lộc, sức khỏe, tình cảm, con số may mắn), tính đúng như mục Tử vi trong app.
Không cần duyệt từng ngày. Ngày đã đăng được ghi trong `facebook/tu-vi/da-dang.txt`.

- Xem trước trên máy: `node facebook/tu-vi-hang-ngay.mjs --thu --ngay 2026-12-20` (cần `cd tests && npm ci` trước),
  ảnh và chữ nằm trong `facebook/tu-vi/thu/`.
- Tạm dừng: vào https://github.com/trinhdogiza-eng/tree-ebook-app/settings/variables/actions, thêm biến
  `TUVI_HANG_NGAY` = `tat`. Xoá biến để đăng lại.

## Tự viết hoặc sửa một bài

```
---
dang_luc: 2026-12-03 19:00
lien_ket: https://app.dvt-treebook.com
---
Nội dung bài đăng ở đây.
```

`lien_ket` có thể bỏ trống. Muốn hoãn một bài, sửa `dang_luc`. Muốn bỏ, xoá tệp.

## Nội dung nên tránh
Chỉ giới thiệu Tree Ebook như app đọc sách của riêng bạn. Không đăng hay quảng bá sách có bản quyền,
sách người lớn hoặc đường dẫn tới thư viện sách chia sẻ công khai.
