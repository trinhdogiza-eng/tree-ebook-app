# Tạo sách nói giọng VieNeu trên máy tính

Công cụ này đọc trước cả cuốn sách bằng giọng VieNeu (ví dụ Hải Đăng), ngay trên máy tính Windows của anh,
không cần máy chủ và không cần card đồ hoạ. Kết quả là các tệp âm thanh nhỏ lưu vào Google Drive. App Tree Ebook
trên điện thoại tự tìm thấy và phát, nghe mượt và vẫn phát khi khoá màn hình, như nghe podcast.

## Cài đặt (làm 1 lần)

1. **Cài Python.** Mở PowerShell rồi chạy:
   ```
   winget install -e --id Python.Python.3.12
   ```
   Hoặc tải bản cài từ python.org. Khi cài, nhớ tick ô "Add python.exe to PATH". Cài xong thì đóng PowerShell.
2. **Lấy công cụ.** Tải thư mục `tools/sach-noi` (gồm 5 tệp) về máy, ví dụ vào `E:\OneDrive\WORKS\SachNoi`.
3. **Cài thư viện.** Bấm đúp `cai-dat.bat`. Lần đầu mất vài phút để tải khoảng 300 MB.
4. **Tạo thư mục trên Google Drive** tên `Tree Sách nói`, rồi đặt chia sẻ là **"Bất kỳ ai có đường liên kết" → Người xem**.
   Thư mục này phải nằm trong ổ Google Drive đã đồng bộ về máy tính (ứng dụng Google Drive cho máy tính),
   ví dụ `G:\My Drive\Tree Sách nói`.
5. **Báo cho app biết thư mục.** Trong app, vào Aa → Đọc to → Thư mục sách nói → Đặt link, rồi dán link thư mục ở bước 4.
   Nếu anh đã đăng nhập Google Drive trong app, chỉ cần đặt trên 1 máy là các máy khác cũng nhận.

## Tạo sách nói

- Kéo thả tệp `.epub` vào `tao-sach-noi.bat`. Có thể kéo nhiều cuốn một lúc.
- Lần đầu, công cụ hỏi thư mục lưu: dán `G:\My Drive\Tree Sách nói`. Công cụ nhớ thư mục này cho các lần sau.
- Công cụ làm từng chương. Chương nào xong là lưu ngay, nên có thể nghe các chương đầu trong lúc máy làm tiếp.
- Dừng giữa chừng không sao. Kéo thả lại cuốn đó vào `tao-sach-noi.bat` thì công cụ làm tiếp các chương còn thiếu.

**Quan trọng:** dùng đúng tệp `.epub` đã mở trong app. App nhận ra sách nói theo mã tính từ nội dung tệp, nên
một bản khác của cùng cuốn sách sẽ không khớp. Nếu sách lấy từ thư viện Tree Ebook, hãy tải đúng tệp đó từ Drive,
hoặc dùng Aa → Tệp → Chia sẻ / Lưu tệp sách trong app.

## Chạy bằng dòng lệnh (tuỳ chọn)

```
.venv\Scripts\python sach_noi.py "Sách.epub" --giong "Ngọc Huyền" --chuong 3-10
```

- `--giong`: tên giọng. 25 giọng giống trong app; mặc định là Hải Đăng.
- `--chuong 3-10`: chỉ làm các chương thứ 3 đến 10, tính theo thứ tự trong tệp sách.
- `--chat-luong cao`: dùng bản fp32, chậm hơn khoảng 3 lần, giọng chuẩn hơn một chút.
- `--ra "thư mục"`: đổi thư mục lưu.
- `--luong 8`: số luồng CPU. Mặc định công cụ tự chọn.

## Kích thước và tốc độ

- Mỗi phút âm thanh khoảng 0,3 MB (MP3 40 kbps). Một cuốn 10 giờ khoảng 180 MB.
- Máy thử 4 nhân tạo nhanh khoảng 1,9 lần thời gian đọc, nghĩa là 10 giờ sách mất khoảng 5 giờ. Máy i5‑14500
  nhiều nhân hơn nên sẽ nhanh hơn. Số đo thật hiện ở cuối mỗi chương.
- Điện thoại chỉ giữ chương đang nghe và 4 chương kế tiếp (tải sẵn khi có mạng), chương đã nghe thì tự xoá.

## Lưu ý

Tệp âm thanh của sách có bản quyền chỉ để anh nghe riêng. Ai có link thư mục đều nghe được, nên đừng chia sẻ link đó.
