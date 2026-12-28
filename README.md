# TimeKing

[**Mở TimeKing trên GitHub Pages**](https://hachngochai.github.io/TimeKing/)

Công cụ soạn thời khóa biểu cho sinh viên Đại học Bách khoa Hà Nội. TimeKing chạy trong trình duyệt, không đăng nhập SIS và không đăng ký lớp thay sinh viên.

## Xếp lịch từ tệp và ảnh

1. Chọn **Tải lịch** rồi mở tệp XLSX hoặc CSV của học kỳ. Có thể kéo cả bảng và ảnh vào trang cùng lúc. Tệp mới được mở thay cho dữ liệu minh họa.
2. Chọn **Ảnh mã HP** hoặc dán ảnh bằng Ctrl + V. Ảnh cắt sát cột mã, chữ nằm ngang và đủ rõ cho kết quả tốt hơn. Hỗ trợ tối đa 6 ảnh PNG, JPG hoặc WebP mỗi lần.
3. Kiểm tra từng mã so với ảnh. Mã nghi ngờ có thể được sửa trực tiếp hoặc chấp nhận theo gợi ý. Chỉ mã có nhóm lớp hợp lệ mới được xếp. Nếu thiếu mã, gõ bổ sung hoặc chọn **Quét kỹ hơn**.
4. Nhấn **Xếp lịch**. Dùng nút tùy chọn cạnh **Xếp lịch tự động** để đặt ngày nghỉ, khung giờ, ưu tiên ít ngày học hoặc ít khoảng trống. Chọn học phần hoặc ô lịch để xem chi tiết, ghim hoặc bỏ ghim lớp.
5. Bật **Đổi lớp** bên trái **Xuất lịch**. Kéo môn vào ô xanh, hoặc chạm vào môn rồi chạm giờ mới. Ô đỏ báo giờ xung đột hoặc ngoài giới hạn đã chọn. Nếu nhiều nhóm lớp cùng giờ, hãy chọn nhóm theo các buổi kèm, tuần và phòng. Web chỉ cho đổi sang nhóm lớp có trong dữ liệu. Các buổi trong nhóm đổi cùng nhau cho cả kỳ, các môn khác giữ nguyên.
6. Dùng **Ctrl + Z** để hoàn tác, **Ctrl + Y** để làm lại hoặc dùng hai nút trên bảng. Chọn **Xong** để giữ lớp đã đổi và quay về chế độ xem ban đầu. Môn đã đổi sẽ được ghim. Có thể bỏ ghim bằng cách nhấn vào học phần.
7. Chuyển phương án và xem từng tuần. Dùng **Lưu lịch** để giữ lại trên trình duyệt này. Trong **Xuất lịch** có thể tải CSV, in thành PDF hoặc sao chép mã lớp.

Để thử nhanh, bấm **Tệp mẫu**, mở lại CSV vừa tải và nhập các mã MI1111, IT1110, PH1111, CH1010, FL1101, SSH1111. Mã lớp, phòng và lịch đi kèm chỉ là ví dụ.

## Xếp lớp trực tiếp

Nhập tên môn, giảng viên, mã học phần hoặc mã lớp vào ô tìm kiếm bên cạnh lịch. Nút cộng thêm môn vào danh sách. Mở môn để xem từng nhóm, rê chuột hoặc nhấn biểu tượng mắt để xem trước. Kéo thẻ nhóm vào lịch hoặc chọn **Ghim lớp**. Giờ học luôn lấy từ tệp, bao gồm cả buổi kèm và các tuần học luân phiên.

- **Tự động** tìm các tổ hợp đủ môn ngay khi chọn học phần.
- **Thủ công** chỉ hiện nhóm đã ghim. Bạn có thể lưu lịch đang xếp dở. Bỏ ghim để đưa một môn về danh sách chờ.
- **Kết hợp** giữ các lớp bạn đã ghim rồi xếp nốt những môn còn lại khi nhấn nút xếp. Nếu một lựa chọn đòi hỏi đổi lớp khác, dùng **Thử đổi** để xem thay đổi trước khi xác nhận.

Trên điện thoại, nhấn **Học phần** để mở danh sách. Trong **Đổi lớp**, chạm vào môn rồi chọn giờ thay thế ở đầu bảng. Trên máy tính, nút cạnh số phương án dùng để ẩn hoặc hiện thanh bên.

## Nhập bảng lớp từ ĐKTC

1. Mở [ĐKTC HUST](https://e.hust.edu.vn/dktc/) và chọn **Bước 1 · Chọn lớp**. Sao chép các bảng lớp đang hiển thị, gồm cột số thứ tự đến sĩ số. Chỉ sao chép bảng lớp.
2. Trên TimeKing, chọn **Soạn lịch → Dán bảng ĐKTC**, dán bảng và kiểm tra số học phần, lớp và buổi trước khi chọn **Nhập vào lịch**. Tùy chọn giữ bản nhập lưu các trường của bảng lớp trong thẻ trình duyệt hiện tại. Tắt tùy chọn khi dùng máy chung.
3. Bấm **Bảng ĐKTC** để tìm theo mã, tên học phần hoặc ghi chú. Lớp đã đăng ký thành công được ghim nếu xác định được nhóm lớp. Lớp đóng hoặc hết chỗ chỉ dùng để tra cứu, trừ lớp bạn đã đăng ký thành công. Lớp chưa có giờ vẫn được liệt kê và không chiếm ô trên lịch.

Đây là bản chụp dữ liệu lúc sao chép. TimeKing không kết nối với phiên đăng nhập HUST. Muốn cập nhật sĩ số và tình trạng đăng ký, hãy dán lại bảng mới. Dữ liệu cá nhân không được đưa vào mã nguồn trang web.

## Đăng ký nhanh (Fast Register)

1. Mở thời khóa biểu từ tệp của học kỳ hoặc mở lịch đã lưu. Chọn **Đăng ký nhanh**. Bảng lấy các môn đã xếp của cả kỳ, kể cả khi bạn đang xem một tuần. Các môn chưa xếp được liệt kê riêng.
2. Chọn **Đặt giờ mở** nếu cần đếm ngược theo giờ Việt Nam. Đánh dấu sao cho các môn ưu tiên. Nhấn **Mở QLĐT** để mở [cổng sinh viên HUST](https://qldt.hust.edu.vn/students) ở cửa sổ hoặc thẻ riêng tùy trình duyệt.
3. Nhấn một mã lớp để sao chép. Tìm và chọn lớp trên QLĐT, sau đó nhấn **Đánh dấu** ở môn tương ứng trong TimeKing. Có thể gom nhiều môn vào một lượt. Đối chiếu các lớp kèm theo [hướng dẫn đăng ký của HUST](https://storage.googleapis.com/hust-files/info-portal/2026-12-16_08-24-22/HD%20DK%20lop%20hoc%20ky%2020262-V2.20261216.pdf).
4. Nếu đã chọn cả nhóm bên QLĐT, dùng nút **Đánh dấu … môn** để gom nhanh. Các môn đã đăng ký hoặc đã báo hết chỗ sẽ được bỏ qua.
5. **Mỗi lần xác nhận đăng ký, nhập OTP 6 số từ Authenticator trực tiếp trên QLĐT.** TimeKing không nhận OTP, truy cập tài khoản hay gửi đăng ký. Dùng **Đối chiếu kết quả** và chỉ tích các môn đã thành công trên QLĐT. Những môn còn lại giữ trạng thái đã chọn để bạn xử lý tiếp.
6. Nếu lớp đầy, nhấn **Hết chỗ?**, chọn đúng mã hết chỗ rồi chọn **Đổi & ghim** hoặc **Ghi hết chỗ**. TimeKing lọc các nhóm khác theo lịch cả kỳ, chương trình, giờ học và mã bạn báo đầy. Hãy kiểm tra sĩ số thực tế và chọn lại lớp trên QLĐT. Thay đổi lịch trong TimeKing không thay đổi đăng ký trên cổng trường.

Tiến độ do bạn tự đánh dấu, lưu theo nguồn dữ liệu và nhóm mã lớp trong thẻ trình duyệt hiện tại (sessionStorage). Lưu lịch trước khi tải lại trang để có thể mở lại đúng dữ liệu trong thẻ này. Tải lại tệp từ máy tạo một nguồn mới. Đặt lại tiến độ không xóa lịch đã lưu.

## Đi bộ giữa các tòa

Chọn **Bản đồ** trên lịch để xem lộ trình từng chặng, phóng to và hiệu chỉnh số phút từ D3 đến D9. Mốc mặc định 5 phút là giả định. Chọn **Ít đi bộ** để xếp lại cả kỳ theo các điều kiện đang có. Các lớp đã ghim vẫn giữ nguyên. Nếu đủ dữ liệu, danh sách phương án hiển thị tổng số phút ước tính để so sánh.

Sơ đồ được dựng từ bản đồ Bách khoa do người dùng cung cấp. Các đoạn đường và vị trí tiếp cận tòa nhà là xấp xỉ. TimeKing tìm đường ngắn trên mạng lối đi minh họa và quy đổi theo mốc đã chọn. Không dùng GPS. Thời gian qua đường, lên tầng và đi trong cùng một tòa chưa được tính.

Chỉ tính chuyển lớp giữa các buổi liên tiếp trong cùng ngày và cùng tuần, kể cả qua giờ trưa. Không tính đi từ nhà tới trường. Buổi thiếu tuần được tính trong các tuần học đã biết. Nếu thiếu toàn bộ tuần, ứng dụng tính một tuần mẫu. Các chặng thiếu thông tin phòng được liệt kê riêng. Khi xếp, ưu tiên ít chặng chưa rõ, sau đó tổng thời gian đi bộ thấp, sau cùng là ít lượt có nguy cơ đến trễ. Đây là ước tính trong các phương án đã duyệt.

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
| Chương trình, CTĐT, Hệ đào tạo | CT Chuẩn, Elitech, SIE | Lọc nhóm lớp ở cả ba chế độ. Khi chọn một chương trình, nhóm thiếu toàn bộ thông tin chương trình sẽ bị ẩn. Chọn Tất cả để xem lại. |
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
