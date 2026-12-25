// Một mục trong trang thông tin: tiêu đề và các đoạn văn.
export interface InfoSection {
  title: string;
  paragraphs: string[];
}

// Nội dung đầy đủ của một trang thông tin.
export interface InfoPageContent {
  title: string;
  intro: string;
  sections: InfoSection[];
}

// Mỗi con số dưới đây là quy tắc hệ thống đang áp dụng; đổi quy tắc thì sửa cả ở đây.
export const INFO_PAGES = {
  terms: {
    title: 'Điều khoản sử dụng',
    intro: 'CinePulse là đồ án tốt nghiệp, dùng để trình bày một hệ thống đặt vé xem phim. Các rạp, suất chiếu và vé trên trang không có giá trị sử dụng ngoài đời.',
    sections: [
      {
        title: 'Tài khoản',
        paragraphs: [
          'Bạn đặt vé được mà không cần tài khoản. Tài khoản dùng để nhận mã ưu đãi, tích điểm và xem lại mọi vé. Mỗi email dùng cho một tài khoản.',
          'Nếu bạn mua vé khi chưa có tài khoản rồi đăng ký bằng cùng email, các vé đó tự có trong tài khoản nhưng không được cộng điểm.',
          'Bạn tự giữ mật khẩu của mình. Khi đổi mật khẩu, tài khoản được đăng xuất trên mọi thiết bị.',
        ],
      },
      {
        title: 'Đặt vé',
        paragraphs: [
          'Mỗi lần đặt tối đa 8 ghế. Ghế được giữ 5 phút để bạn chọn bắp nước và tạo đơn, sau đó bạn có 5 phút để thanh toán.',
          'Mỗi người chỉ có một đơn chờ thanh toán. Hãy thanh toán hoặc hủy đơn đó trước khi đặt đơn mới.',
          'Khi chọn ghế, bạn không được để trống một ghế lẻ giữa các ghế, sát tường hay sát lối đi. Nếu dãy đó chỉ còn cách chừa một ghế thì bạn vẫn đặt được.',
          'Giá vé phụ thuộc loại phòng, loại ghế, ngày chiếu, giờ chiếu và định dạng 3D. Ngày lễ tính theo giá cuối tuần cộng phụ thu. Số tiền cuối cùng hiện ở bước xác nhận đơn, trước khi bạn thanh toán.',
        ],
      },
      {
        title: 'Vé học sinh, sinh viên và trẻ em',
        paragraphs: [
          'Vé học sinh, sinh viên dành cho người có thẻ còn hạn. Vé trẻ em dành cho người dưới 13 tuổi và không bán cho phim T13, T16, T18. Ghế đôi chỉ có một giá cho hai người.',
          'Nhân viên kiểm tra thẻ hoặc giấy tờ có ngày sinh khi soát vé. Nếu không có giấy tờ phù hợp, vé này không dùng để vào phòng chiếu được và không được hoàn tiền.',
        ],
      },
      {
        title: 'Độ tuổi xem phim',
        paragraphs: [
          'Phim được phân loại P, K, T13, T16 và T18. Người mua chịu trách nhiệm chọn phim phù hợp với độ tuổi của người xem.',
          'Rạp có thể kiểm tra giấy tờ và từ chối người xem không đủ tuổi. Vé trong trường hợp này không được hoàn tiền.',
        ],
      },
      {
        title: 'Mã ưu đãi và điểm',
        paragraphs: [
          'Mỗi mã ưu đãi dùng được một lần cho mỗi tài khoản và chỉ dùng được khi đăng nhập. Nếu đơn bị hủy hoặc hết hạn, bạn được dùng lại mã.',
          'Một số mã có điều kiện về đơn tối thiểu, mức giảm tối đa, ngày chiếu hoặc rạp. Đơn tối thiểu tính trên tổng tiền vé và bắp nước trước khi giảm.',
          'Bạn nhận điểm bằng 10% số tiền đã trả; hạng Bạc nhận 12% và hạng Vàng nhận 15%. Mỗi điểm trị giá 1 đồng và trả được tối đa 20% giá trị đơn. Nếu mã ưu đãi đã giảm gần hết đơn, hệ thống chỉ trừ số điểm đủ cho phần còn lại.',
          'Hạng được xét theo số tiền vé đã trả trong 12 tháng gần nhất: Bạc từ 2.000.000 đồng, Vàng từ 5.000.000 đồng. Đơn được hoàn tiền không tính vào hạng, và điểm thưởng của đơn đó bị thu lại.',
          'Trong tháng sinh, khách đã khai ngày sinh nhận một mã giảm 20%, tối đa 50.000 đồng, dùng một lần trong tháng đó. Ngày sinh đã khai không tự đổi được; nếu khai nhầm, hãy liên hệ rạp.',
        ],
      },
      {
        title: 'Đánh giá phim',
        paragraphs: [
          'Khách đã xem phim tại rạp được chấm sao và viết nhận xét, mỗi phim một bài. Tên của bạn hiện cùng bài viết. Rạp có thể ẩn bài có lời lẽ xúc phạm, quảng cáo hoặc tiết lộ nội dung phim.',
        ],
      },
    ],
  },
  ticketPolicy: {
    title: 'Chính sách vé và hoàn tiền',
    intro: 'Vé đã thanh toán không hủy và không đổi được. Rạp chỉ hoàn tiền trong các trường hợp dưới đây.',
    sections: [
      {
        title: 'Khi rạp hủy suất chiếu',
        paragraphs: [
          'Bạn được hoàn toàn bộ số tiền đã trả cho đơn, gồm cả bắp nước. Rạp gửi email cho bạn; nếu có tài khoản, bạn nhận thêm thông báo trên trang.',
        ],
      },
      {
        title: 'Khi rạp đổi giờ chiếu',
        paragraphs: [
          'Bạn được chọn giữ vé hoặc hoàn tiền, trước giờ chiếu 2 tiếng. Nếu rạp đổi giờ quá sát, bạn được chọn tới lúc suất mới bắt đầu.',
          'Nếu bạn không chọn, vé vẫn dùng được cho giờ mới.',
        ],
      },
      {
        title: 'Khi thanh toán bị trùng hoặc tới trễ',
        paragraphs: [
          'Nếu bạn trả hai lần cho một đơn, hoặc tiền tới sau khi đơn đã đóng, khoản thừa được ghi nhận để hoàn lại.',
        ],
      },
      {
        title: 'Nhận lại tiền',
        paragraphs: [
          'Nhân viên rạp xử lý từng khoản hoàn. Bạn xem tình trạng hoàn tiền trong chi tiết đơn hoặc trang Tra cứu vé, và nhận email khi rạp đã hoàn xong.',
        ],
      },
      {
        title: 'Vào rạp',
        paragraphs: [
          'Rạp bắt đầu soát vé trước giờ chiếu 60 phút. Hãy mở mã QR trong mục Vé của tôi, trang Tra cứu vé hoặc email vé; mỗi mã chỉ dùng được một lần.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Chính sách bảo mật',
    intro: 'Trang này cho biết hệ thống lưu thông tin gì của bạn và dùng vào việc gì.',
    sections: [
      {
        title: 'Thông tin được lưu',
        paragraphs: [
          'Họ tên, email và mật khẩu đã mã hóa khi bạn tạo tài khoản. Số điện thoại, ngày sinh và giới tính chỉ được lưu nếu bạn tự nhập trong hồ sơ.',
          'Nếu bạn mua vé không đăng nhập: họ tên, số điện thoại và email bạn nhập khi đặt.',
          'Đơn đặt vé, vé, điểm và kết quả thanh toán của bạn; phim yêu thích và đánh giá bạn viết.',
          'Nếu bạn đăng nhập bằng Google: họ tên, email và mã tài khoản Google. CinePulse không nhận mật khẩu Google của bạn.',
        ],
      },
      {
        title: 'Mục đích sử dụng',
        paragraphs: [
          'Để đặt vé, soát vé, hoàn tiền và gửi thông báo về đơn của bạn. Nhân viên rạp có thể tìm đơn theo mã đơn, email hoặc số điện thoại để hỗ trợ bạn.',
        ],
      },
      {
        title: 'Thanh toán',
        paragraphs: [
          'Bạn nhập thông tin thanh toán trên trang của Stripe, MoMo hoặc PayPal. CinePulse không nhận và không lưu số thẻ hay mật khẩu ví của bạn.',
        ],
      },
      {
        title: 'Trợ lý chọn phim',
        paragraphs: [
          'Nội dung bạn hỏi trợ lý được gửi tới một dịch vụ AI bên ngoài để tạo câu trả lời. Đừng nhập mật khẩu hoặc thông tin riêng tư vào khung chat.',
          'Khi bạn đăng nhập, cuộc trò chuyện được lưu 24 giờ kể từ câu hỏi đầu tiên rồi tự xóa. Bạn có thể xóa sớm hơn bằng nút Xóa cuộc trò chuyện.',
        ],
      },
      {
        title: 'Quyền của bạn',
        paragraphs: [
          'Bạn xem và sửa hồ sơ trong mục tài khoản. Để yêu cầu xóa tài khoản, hãy liên hệ một rạp ở trang Liên hệ.',
        ],
      },
    ],
  },
} satisfies Record<string, InfoPageContent>;

// Khóa trang dùng trong router.
export type InfoPageKey = keyof typeof INFO_PAGES;

// Câu hỏi thường gặp và câu trả lời ngắn.
export const FAQ_ITEMS = [
  { question: 'Tôi có cần tài khoản để mua vé không?', answer: 'Không. Bạn nhập họ tên, số điện thoại và email khi đặt, vé được gửi qua email. Mã ưu đãi và điểm chỉ dùng được khi đăng nhập.' },
  { question: 'Tôi mua không đăng nhập thì xem lại vé ở đâu?', answer: 'Ở trang Tra cứu vé. Bạn nhập mã đơn cùng email hoặc số điện thoại đã đặt.' },
  { question: 'Tôi có hủy hoặc đổi vé được không?', answer: 'Không. Vé đã thanh toán không hủy và không đổi được. Bạn chỉ được hoàn tiền khi rạp hủy hoặc đổi giờ suất chiếu.' },
  { question: 'Tôi thanh toán bị lỗi thì có mất ghế không?', answer: 'Không mất ngay. Ghế được giữ tới hết hạn của đơn. Bạn mở lại đơn và thử lại hoặc chọn cách thanh toán khác.' },
  { question: 'Tôi đã trả tiền nhưng chưa thấy vé?', answer: 'Hãy mở lại đơn trong tài khoản hoặc trang Tra cứu vé. Hệ thống tự hỏi lại cổng thanh toán và cập nhật vé khi cổng xác nhận đã nhận tiền.' },
  { question: 'Vé của tôi nằm ở đâu?', answer: 'Trong mục Vé của tôi nếu bạn có tài khoản, và trong email vé. Mỗi ghế có một mã QR, bạn đưa mã này cho nhân viên khi vào rạp.' },
  { question: 'Tôi nên tới rạp lúc nào?', answer: 'Rạp bắt đầu soát vé trước giờ chiếu 60 phút. Bạn nhận lời nhắc qua email trước giờ chiếu 2 tiếng.' },
  { question: 'Một lần đặt được bao nhiêu ghế?', answer: 'Tối đa 8 ghế. Ghế được giữ 5 phút trong lúc bạn hoàn tất đơn.' },
  { question: 'Vì sao tôi không chọn được ghế tôi muốn?', answer: 'Lựa chọn của bạn đang để trống một ghế lẻ. Hãy chọn sát ghế bên cạnh, hoặc chừa từ hai ghế trở lên.' },
  { question: 'Mua vé học sinh, sinh viên hoặc trẻ em thế nào?', answer: 'Bạn chọn loại vé cho từng ghế ở bước xác nhận đơn. Khi vào rạp, hãy mang thẻ học sinh, sinh viên hoặc giấy tờ có ngày sinh của trẻ dưới 13 tuổi.' },
  { question: 'Điểm tích lũy dùng thế nào?', answer: 'Bạn nhận điểm bằng 10% đến 15% số tiền đã trả, tùy hạng thành viên. Khi đặt vé, bạn dùng điểm để trừ tiền hoặc đổi bắp nước, tối đa 20% giá trị đơn.' },
  { question: 'Ký hiệu P, K, T13, T16, T18 nghĩa là gì?', answer: 'P là phim cho mọi lứa tuổi. K là người dưới 13 tuổi phải xem cùng cha mẹ hoặc người giám hộ. T13, T16, T18 là phim cho người từ đủ 13, 16, 18 tuổi.' },
] as const;
