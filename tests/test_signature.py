from shuffalo.signature import signature


def test_signature_sorts_letters_of_a_word():
    assert signature("silent") == "eilnst"
