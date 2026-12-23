# TimeKing

[**Mở TimeKing trên GitHub Pages**](https://hachngochai.github.io/TimeKing/)

Công cụ soạn thời khóa biểu cho sinh viên Đại học Bách khoa Hà Nội. TimeKing chạy trong trình duyệt, không đăng nhập SIS và không đăng ký lớp thay sinh viên.

## Xếp lịch từ tệp và ảnh

1. Chọn **Tải thời khóa biểu** rồi mở tệp XLSX hoặc CSV của học kỳ. Có thể kéo cả bảng và ảnh vào trang cùng lúc. Tệp mới được mở thay cho dữ liệu minh họa.
2. Chọn **Ảnh mã học phần** hoặc dán ảnh bằng Ctrl + V. Ảnh cắt sát cột mã, chữ nằm ngang và đủ rõ cho kết quả tốt hơn. Hỗ trợ tối đa 6 ảnh PNG, JPG hoặc WebP mỗi lần.
3. Kiểm tra từng mã so với ảnh. Mã nghi ngờ có thể được sửa trực tiếp hoặc chấp nhận theo gợi ý. Chỉ mã có nhóm lớp hợp lệ mới được xếp. Nếu thiếu mã, gõ bổ sung hoặc chọn **Quét kỹ hơn**.
4. Nhấn **Xếp lịch**. Dùng nút tùy chọn cạnh **Xếp lịch tự động** để đặt ngày nghỉ, khung giờ, ưu tiên ít ngày học hoặc ít khoảng trống. Chọn học phần hoặc ô lịch để xem chi tiết, ghim hoặc bỏ ghim lớp.
5. Bật **Tự fix** bên trái **Xuất lịch**. Kéo môn vào ô xanh, hoặc chạm vào môn rồi chạm giờ mới. Ô đỏ báo giờ xung đột hoặc ngoài giới hạn đã chọn. Nếu nhiều nhóm lớp cùng giờ, hãy chọn nhóm theo các buổi kèm, tuần và phòng. Web chỉ cho đổi sang nhóm lớp có trong dữ liệu. Các buổi trong nhóm đổi cùng nhau cho cả kỳ, các môn khác giữ nguyên.
6. Dùng **Ctrl + Z** để hoàn tác, **Ctrl + Y** để làm lại hoặc dùng hai nút trên bảng. Chọn **Xong** để giữ lớp đã đổi và quay về chế độ xem ban đầu. Môn đã đổi sẽ được ghim. Có thể bỏ ghim bằng cách nhấn vào học phần.
7. Chuyển phương án và xem từng tuần. Dùng **Lưu lịch** để giữ lại trên trình duyệt này. Trong **Xuất lịch** có thể tải CSV, in thành PDF hoặc sao chép mã lớp.

Để thử nhanh, bấm **Tệp mẫu**, mở lại CSV vừa tải và nhập các mã MI1111, IT1110, PH1111, CH1010, FL1101, SSH1111. Mã lớp, phòng và lịch đi kèm chỉ là ví dụ.

## Định dạng đầu vào

Mỗi dòng mô tả một buổi học. Các buổi có cùng mã học phần và mã lớp được gom lại. Một tệp nên chứa một học kỳ.

| Cột | Ví dụ | Cách dùng |
| --- | --- | --- |
| Mã HP, Mã học phần | MI1111 | Đối chiếu với ảnh |
| Mã lớp | 156201 | Xác định lớp đăng ký |
| Thứ | 2, T2, Thứ hai | Từ thứ hai đến chủ nhật |
| Thời gian | 0645-0910 hoặc 06:45-09:10 | Ưu tiên giờ trong tệp. Có thể tách cột giờ bắt đầu và kết thúc |
| Tiết bđ, Tiết kt, Buổi | 1, 3, Sáng | Dự phòng khi không có giờ, dùng [khung tiết của HUST](https://ctt.hust.edu.vn/DisplayWeb/DisplayBaiViet?baiviet=33321) |
| Tuần học | 1-8,10-17 | Không ghi tuần thì kiểm tra trùng như học mọi tuần |
| Mã lớp kèm, Loại lớp | 156201, BT | Liên kết với lớp khác trong cùng học phần |
| Tên học phần, Phòng, TC, Giảng viên, Nhóm | Giải tích I, D3-201, 4 | Bổ sung thông tin hiển thị |

Có thể tham khảo [cấu trúc bảng thời khóa biểu do HUST công bố](https://hust.edu.vn/uploads/sys/quality-assurance/2019/05/cea-07-01-14-the-teaching-assignment-of-the-see-in-the-last-2-years.409922.21711.pdf). Với tệp XLS cũ, hãy lưu lại dưới dạng XLSX hoặc CSV UTF-8. Kiểm tra **Chi tiết tệp** nếu thiếu môn.

## Giới hạn và dữ liệu

- Mỗi phương án chọn một nhóm lớp cho mỗi môn. Các buổi xung đột khi trùng thứ, giao nhau về giờ và có tuần học chung. Lớp học khác tuần vẫn có thể cùng giờ.
- TimeKing ghép lớp theo mã lớp kèm có trong bảng. Nếu bảng không ghi liên kết, phần mềm không tự suy ra các cặp LT, BT hay TN bắt buộc. Luôn kiểm tra quy định về nhóm, học phần song hành, lớp còn chỗ, học phí và điều kiện đăng ký trên cổng trường.
- Tìm kiếm theo chiều sâu, duyệt môn ít lựa chọn trước. Giới hạn 45 môn, 80.000 lượt xét và tối đa 60 phương án hiển thị. Khi chạm giới hạn, có thể còn phương án tốt hơn. Có thể ghim thêm lớp để thu hẹp tìm kiếm.
- Tệp gốc và ảnh được xử lý trên thiết bị. Chế độ quét nhanh dùng mẫu ký tự trên máy. Khi không tìm thấy mã khớp hoặc khi chọn quét kỹ, trình duyệt tải [Tesseract.js](https://github.com/naptha/tesseract.js) cùng dữ liệu tiếng Anh từ jsDelivr và nhận diện tại chỗ. Mã đọc được có thể sai hoặc thiếu.
- Lịch lưu gồm thông tin các môn và lựa chọn lớp trong localStorage của trình duyệt, không đồng bộ giữa thiết bị. Xóa dữ liệu trang sẽ mất lịch đã lưu. Không đưa tệp hay ảnh cá nhân lên kho mã nguồn.

## Phát triển

Trang chủ là một tệp HTML độc lập. Mở trực tiếp `index.html` trên Chrome hoặc Edge mới để dùng. Mã nguồn tách theo chức năng trong `src/`. Sau khi sửa mã, dùng Node.js 22 trở lên để tạo lại trang và chạy kiểm thử.

```sh
node build.mjs
node build.mjs --check
node test/planner.mjs
```

Kiểm thử trình duyệt dùng Chrome và Playwright Core.

```sh
npm install --ignore-scripts --no-save --no-package-lock playwright-core@1.56.1
node test/browser.mjs
```

GitHub Pages phục vụ thư mục gốc của nhánh `main`. Khi cập nhật, đưa cả mã nguồn lẫn trang đã tạo lên cùng một commit. GitHub Actions kiểm tra đồng bộ giữa hai bản và chạy thử trên Chrome với dữ liệu minh họa.
